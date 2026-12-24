import { useEffect, useState } from "react";
import { getProfileIdentity } from "@/lib/profile";
import { getValidSession, supabaseConfigured, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase";

/**
 * Presença on-line de verdade (Supabase Realtime Presence), sem simulação.
 *
 * Quem está logado entra no canal `vyron-presence` e se anuncia com
 * nome#tag; quem sai (fecha o app, cai a conexão) some da lista. Sem
 * Supabase configurado ou sem sessão, ninguém aparece on-line — o campo
 * `online` salvo localmente não é usado como verdade.
 *
 * Implementado direto no protocolo Phoenix do Realtime pra não trazer
 * dependência nova (o cliente do projeto é mínimo, ver supabase.ts).
 */

export type PresencePerson = {
  /** id da conta (auth.users). */
  userId: string;
  /** nome#tag em minúsculas — casa com FriendProfile.id. */
  handle: string;
  name: string;
  tag: string;
  /** Foto pública (http/https) ou "". Data URL não viaja no canal. */
  avatar: string;
};

export type PresenceState = {
  connected: boolean;
  /** Todo mundo no canal agora, incluindo você. */
  people: PresencePerson[];
  /** Handles (nome#tag) on-line, pra marcar amigos. */
  onlineHandles: ReadonlySet<string>;
};

const EMPTY: PresenceState = { connected: false, people: [], onlineHandles: new Set() };
const TOPIC = "realtime:vyron-presence";

type RawMeta = Record<string, unknown>;

function personFromMeta(userId: string, meta: RawMeta): PresencePerson | null {
  const name = typeof meta["name"] === "string" ? meta["name"].trim() : "";
  const tag = typeof meta["tag"] === "string" ? meta["tag"].trim() : "";
  if (!name || !tag) return null;
  const avatar = typeof meta["avatar"] === "string" ? meta["avatar"] : "";
  return {
    userId,
    handle: `${name}#${tag}`.toLowerCase(),
    name,
    tag,
    avatar: /^https?:\/\//.test(avatar) ? avatar : "",
  };
}

/** Estado bruto do Presence: { [userId]: { metas: [...] } }. */
export function peopleFromPresenceState(raw: unknown): PresencePerson[] {
  if (!raw || typeof raw !== "object") return [];
  const people: PresencePerson[] = [];
  for (const [userId, entry] of Object.entries(raw as Record<string, unknown>)) {
    const metas =
      entry && typeof entry === "object" && Array.isArray((entry as RawMeta)["metas"])
        ? ((entry as RawMeta)["metas"] as unknown[])
        : [];
    // Várias abas/aparelhos da mesma conta = uma pessoa só.
    for (const meta of metas) {
      if (!meta || typeof meta !== "object") continue;
      const person = personFromMeta(userId, meta as RawMeta);
      if (person) {
        people.push(person);
        break;
      }
    }
  }
  return people.sort((a, b) => a.name.localeCompare(b.name));
}

/** Aplica joins/leaves de um presence_diff sobre a lista atual. */
export function applyPresenceDiff(
  current: PresencePerson[],
  diff: unknown,
): PresencePerson[] {
  if (!diff || typeof diff !== "object") return current;
  const { joins, leaves } = diff as { joins?: unknown; leaves?: unknown };
  const byId = new Map(current.map((person) => [person.userId, person]));
  for (const person of peopleFromPresenceState(leaves)) byId.delete(person.userId);
  for (const person of peopleFromPresenceState(joins)) byId.set(person.userId, person);
  return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
}

function toState(connected: boolean, people: PresencePerson[]): PresenceState {
  return { connected, people, onlineHandles: new Set(people.map((p) => p.handle)) };
}

/**
 * Entra no canal de presença enquanto a tela estiver montada.
 * Reconecta com espera crescente se a conexão cair.
 */
export function useVyronPresence(): PresenceState {
  const [state, setState] = useState<PresenceState>(EMPTY);

  useEffect(() => {
    if (!supabaseConfigured || typeof window === "undefined") return;
    let closed = false;
    let socket: WebSocket | null = null;
    let heartbeat: number | undefined;
    let retry: number | undefined;
    let attempt = 0;
    let ref = 0;
    let people: PresencePerson[] = [];

    const send = (topic: string, event: string, payload: unknown) => {
      if (socket?.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ topic, event, payload, ref: String(++ref) }));
      }
    };

    const connect = async () => {
      const session = await getValidSession();
      if (closed) return;
      if (!session) {
        setState(EMPTY);
        return;
      }
      const me = getProfileIdentity();
      const wsUrl = `${SUPABASE_URL!.replace(/^http/, "ws")}/realtime/v1/websocket?apikey=${encodeURIComponent(SUPABASE_ANON_KEY!)}&vsn=1.0.0`;
      socket = new WebSocket(wsUrl);

      socket.onopen = () => {
        attempt = 0;
        send(TOPIC, "phx_join", {
          config: {
            broadcast: { ack: false, self: false },
            presence: { key: session.user.id },
            private: false,
          },
          access_token: session.access_token,
        });
        heartbeat = window.setInterval(() => send("phoenix", "heartbeat", {}), 25_000);
      };

      socket.onmessage = (message) => {
        let frame: { topic?: string; event?: string; payload?: Record<string, unknown> };
        try {
          frame = JSON.parse(String(message.data)) as typeof frame;
        } catch {
          return;
        }
        if (frame.topic !== TOPIC) return;
        if (frame.event === "phx_reply" && frame.payload?.["status"] === "ok") {
          // Entrou no canal: anuncia-se. Sem isto, ninguém te vê.
          send(TOPIC, "presence", {
            type: "presence",
            event: "track",
            payload: {
              name: me.name,
              tag: me.tag,
              avatar: /^https?:\/\//.test(me.avatar) ? me.avatar : "",
              online_at: new Date().toISOString(),
            },
          });
          setState(toState(true, people));
        } else if (frame.event === "presence_state") {
          people = peopleFromPresenceState(frame.payload);
          setState(toState(true, people));
        } else if (frame.event === "presence_diff") {
          people = applyPresenceDiff(people, frame.payload);
          setState(toState(true, people));
        }
      };

      socket.onclose = () => {
        window.clearInterval(heartbeat);
        if (closed) return;
        people = [];
        setState(EMPTY);
        attempt += 1;
        retry = window.setTimeout(() => void connect(), Math.min(30_000, 1000 * 2 ** attempt));
      };
      socket.onerror = () => socket?.close();
    };

    const restart = () => {
      window.clearTimeout(retry);
      socket?.close();
      void connect();
    };
    window.addEventListener("vyron:auth-changed", restart);
    void connect();

    return () => {
      closed = true;
      window.removeEventListener("vyron:auth-changed", restart);
      window.clearInterval(heartbeat);
      window.clearTimeout(retry);
      // Sair do canal avisa os outros na hora (leave), sem esperar timeout.
      send(TOPIC, "presence", { type: "presence", event: "untrack", payload: {} });
      socket?.close();
    };
  }, []);

  return state;
}
