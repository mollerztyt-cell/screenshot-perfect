import { useSyncExternalStore } from "react";
import { getProfileIdentity } from "@/lib/profile";
import { getValidSession, supabaseConfigured, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase";

/**
 * Presença on-line de verdade (Supabase Realtime Presence), sem simulação.
 * Um socket só pro app inteiro (raiz + Amigos compartilham): dois sockets
 * com a mesma chave faziam untrack de uma tela derrubar a outra.
 */
export type PresencePerson = {
  userId: string;
  handle: string;
  name: string;
  tag: string;
  avatar: string;
  deviceIds: string[];
};

export type PresenceState = {
  connected: boolean;
  people: PresencePerson[];
  onlineHandles: ReadonlySet<string>;
  onlineUserIds: ReadonlySet<string>;
};

const EMPTY: PresenceState = {
  connected: false,
  people: [],
  onlineHandles: new Set(),
  onlineUserIds: new Set(),
};
const TOPIC = "realtime:vyron-presence";
type RawMeta = Record<string, unknown>;

export function normalizeHandle(name: string, tag: string): string {
  return `${name.trim().toLowerCase()}#${tag.trim().replace(/^#+/, "").replace(/\s+/g, "")}`;
}

function personFromMeta(key: string, meta: RawMeta): PresencePerson | null {
  const userId =
    (typeof meta["user_id"] === "string" && meta["user_id"].trim()) ||
    (typeof meta["userId"] === "string" && meta["userId"].trim()) ||
    key.trim();
  if (!userId) return null;
  const name = typeof meta["name"] === "string" && meta["name"].trim() ? meta["name"].trim() : "Jogador";
  const tag = typeof meta["tag"] === "string" && meta["tag"].trim() ? meta["tag"].trim().replace(/^#+/, "") : "0000";
  const avatar = typeof meta["avatar"] === "string" ? meta["avatar"] : "";
  const device =
    (typeof meta["device_id"] === "string" && meta["device_id"]) ||
    (typeof meta["phx_ref"] === "string" && meta["phx_ref"]) ||
    "";
  return {
    userId,
    handle: normalizeHandle(name, tag),
    name,
    tag,
    avatar: /^https?:\/\//.test(avatar) ? avatar : "",
    deviceIds: device ? [device] : [],
  };
}

export function peopleFromPresenceState(raw: unknown): PresencePerson[] {
  if (!raw || typeof raw !== "object") return [];
  const byId = new Map<string, PresencePerson>();
  for (const [key, entry] of Object.entries(raw as Record<string, unknown>)) {
    const metas =
      entry && typeof entry === "object" && Array.isArray((entry as RawMeta)["metas"])
        ? ((entry as RawMeta)["metas"] as unknown[])
        : entry && typeof entry === "object"
          ? [entry]
          : [];
    for (const meta of metas) {
      if (!meta || typeof meta !== "object") continue;
      const person = personFromMeta(key, meta as RawMeta);
      if (!person) continue;
      const old = byId.get(person.userId);
      if (old) old.deviceIds = [...new Set([...old.deviceIds, ...person.deviceIds])];
      else byId.set(person.userId, person);
    }
  }
  return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function applyPresenceDiff(current: PresencePerson[], diff: unknown): PresencePerson[] {
  if (!diff || typeof diff !== "object") return current;
  const { joins, leaves } = diff as { joins?: unknown; leaves?: unknown };
  const byId = new Map(current.map((p) => [p.userId, { ...p, deviceIds: [...p.deviceIds] }]));
  for (const person of peopleFromPresenceState(joins)) {
    const old = byId.get(person.userId);
    byId.set(person.userId, old ? { ...person, deviceIds: [...new Set([...old.deviceIds, ...person.deviceIds])] } : person);
  }
  for (const person of peopleFromPresenceState(leaves)) {
    const old = byId.get(person.userId);
    if (!old) continue;
    // Saiu uma aba/aparelho, outro continua: pessoa segue on-line.
    if (person.deviceIds.length && old.deviceIds.length) {
      old.deviceIds = old.deviceIds.filter((id) => !person.deviceIds.includes(id));
      if (old.deviceIds.length) continue;
    }
    byId.delete(person.userId);
  }
  return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function isPresenceOnline(
  presence: PresenceState,
  profile: { id?: string; userId?: string; name: string; tag: string },
): boolean {
  return Boolean(
    (profile.userId && presence.onlineUserIds.has(profile.userId)) ||
      (profile.id && presence.onlineUserIds.has(profile.id)) ||
      presence.onlineHandles.has(normalizeHandle(profile.name, profile.tag)) ||
      (profile.id && presence.onlineHandles.has(profile.id.trim().toLowerCase())),
  );
}

function toState(connected: boolean, people: PresencePerson[]): PresenceState {
  return {
    connected,
    people,
    onlineHandles: new Set(people.map((p) => p.handle)),
    onlineUserIds: new Set(people.map((p) => p.userId)),
  };
}

/* Singleton compartilhado */
let state: PresenceState = EMPTY;
let listeners = new Set<() => void>();
let refs = 0;
let socket: WebSocket | null = null;
let heartbeat: number | undefined;
let retrackTimer: number | undefined;
let retry: number | undefined;
let joinTimer: number | undefined;
let attempt = 0;
let refSeq = 0;
let generation = 0;
let currentUserId: string | null = null;
let joined = false;
const deviceId = Math.random().toString(36).slice(2) + Date.now().toString(36);

function emit(next: PresenceState) {
  state = next;
  listeners.forEach((listener) => listener());
}
function send(topic: string, event: string, payload: unknown) {
  if (socket?.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify({ topic, event, payload, ref: String(++refSeq) }));
  }
}
function track() {
  if (!joined || !currentUserId) return;
  const me = getProfileIdentity();
  send(TOPIC, "presence", {
    type: "presence",
    event: "track",
    payload: {
      user_id: currentUserId,
      device_id: deviceId,
      name: me.name,
      tag: me.tag,
      avatar: /^https?:\/\//.test(me.avatar) ? me.avatar : "",
      online_at: new Date().toISOString(),
    },
  });
}
function clearTimers() {
  window.clearInterval(heartbeat);
  window.clearInterval(retrackTimer);
  window.clearTimeout(joinTimer);
}
function closeSocket(untrack = false) {
  clearTimers();
  joined = false;
  if (!socket) return;
  const old = socket;
  socket = null;
  old.onopen = old.onmessage = old.onclose = old.onerror = null;
  if (untrack && old.readyState === WebSocket.OPEN) {
    old.send(JSON.stringify({ topic: TOPIC, event: "presence", payload: { type: "presence", event: "untrack", payload: {} }, ref: String(++refSeq) }));
  }
  try { old.close(); } catch { /* já fechado */ }
}
function scheduleReconnect(gen: number) {
  if (refs <= 0 || gen !== generation) return;
  window.clearTimeout(retry);
  attempt += 1;
  retry = window.setTimeout(() => void connect(), Math.min(15_000, 700 * 2 ** Math.min(attempt, 4)));
}
async function connect() {
  if (refs <= 0 || !supabaseConfigured || typeof window === "undefined") return;
  const gen = ++generation;
  window.clearTimeout(retry);
  closeSocket();
  const session = await getValidSession();
  if (gen !== generation || refs <= 0) return;
  if (!session) {
    currentUserId = null;
    emit(EMPTY);
    return;
  }
  currentUserId = session.user.id;
  const wsUrl = `${SUPABASE_URL!.replace(/^http/, "ws")}/realtime/v1/websocket?apikey=${encodeURIComponent(SUPABASE_ANON_KEY!)}&vsn=1.0.0`;
  const ws = new WebSocket(wsUrl);
  socket = ws;
  ws.onopen = () => {
    if (gen !== generation) return;
    send(TOPIC, "phx_join", {
      config: { broadcast: { ack: false, self: false }, presence: { key: session.user.id }, private: false },
      access_token: session.access_token,
    });
    heartbeat = window.setInterval(() => send("phoenix", "heartbeat", {}), 15_000);
    joinTimer = window.setTimeout(() => { if (!joined) { closeSocket(); scheduleReconnect(gen); } }, 8_000);
  };
  ws.onmessage = (message) => {
    if (gen !== generation) return;
    let frame: { topic?: string; event?: string; payload?: Record<string, unknown> };
    try { frame = JSON.parse(String(message.data)) as typeof frame; } catch { return; }
    if (frame.topic !== TOPIC) return;
    if (frame.event === "phx_reply") {
      if (frame.payload?.["status"] === "ok") {
        if (!joined) {
          joined = true;
          attempt = 0;
          window.clearTimeout(joinTimer);
          track();
          window.clearInterval(retrackTimer);
          retrackTimer = window.setInterval(track, 20_000);
          emit(toState(true, state.people));
        }
      } else {
        closeSocket();
        scheduleReconnect(gen);
      }
    } else if (frame.event === "presence_state") {
      emit(toState(true, peopleFromPresenceState(frame.payload)));
    } else if (frame.event === "presence_diff") {
      emit(toState(true, applyPresenceDiff(state.people, frame.payload)));
    } else if (frame.event === "phx_error" || frame.event === "phx_close") {
      closeSocket();
      scheduleReconnect(gen);
    }
  };
  ws.onclose = () => {
    if (gen !== generation) return;
    clearTimers();
    joined = false;
    socket = null;
    emit(EMPTY);
    scheduleReconnect(gen);
  };
  ws.onerror = () => { try { ws.close(); } catch { /* noop */ } };
}
function wake() {
  if (refs <= 0) return;
  if (!socket || socket.readyState === WebSocket.CLOSED || socket.readyState === WebSocket.CLOSING) void connect();
  else if (joined) track();
}
function restart() { void connect(); }
function subscribe(listener: () => void) {
  listeners.add(listener);
  refs += 1;
  if (refs === 1) {
    window.addEventListener("vyron:auth-changed", restart);
    window.addEventListener("vyron:profile-changed", track);
    window.addEventListener("online", wake);
    document.addEventListener("visibilitychange", wake);
    void connect();
  }
  return () => {
    listeners.delete(listener);
    refs -= 1;
    if (refs > 0) return;
    generation += 1;
    window.removeEventListener("vyron:auth-changed", restart);
    window.removeEventListener("vyron:profile-changed", track);
    window.removeEventListener("online", wake);
    document.removeEventListener("visibilitychange", wake);
    window.clearTimeout(retry);
    closeSocket(true);
    currentUserId = null;
    emit(EMPTY);
  };
}

export function useVyronPresence(): PresenceState {
  return useSyncExternalStore(subscribe, () => state, () => EMPTY);
}
