import { useSyncExternalStore } from "react";
import { getStoredSession, supabaseConfigured, supabaseRest } from "@/lib/supabase";

/**
 * Amigos: logado, tudo vem do Supabase (friend_requests + conversations/
 * messages, atualização por poll curto). Sem sessão, cai no estado local
 * do navegador (fallback). A tela só lê `useFriendsState()` e chama as
 * ações abaixo; as remotas têm sufixo Remote e devolvem Promise.
 */
export const FRIENDS_STORAGE_KEY = "vyron.friends.v1";
const LEGACY_REQUESTS_KEY = "vyron.friendRequests";
const FRIENDS_EVENT = "vyron:friends-changed";

export type FriendProfile = {
  /** Local: nome#tag em minúsculas. Remoto: uuid da conta (handle pode repetir). */
  id: string;
  /** Uuid da conta no Supabase, quando o perfil é real. */
  userId?: string;
  name: string;
  tag: string;
  online: boolean;
  /** Ex.: "Jogando Resident Evil 4" — só quando on-line. */
  activity?: string;
};

export type FriendMessage = {
  id: string;
  from: "me" | "friend";
  text: string;
  at: number;
  kind?: "invite" | "nudge";
  game?: { id: string; title: string; console: string; cover: string };
  accepted?: boolean;
};

export type FriendsState = {
  /** Pedidos recebidos, aguardando aceitar/recusar. */
  incoming: FriendProfile[];
  /** Pedidos que você enviou. */
  outgoing: FriendProfile[];
  friends: FriendProfile[];
  messages: Record<string, FriendMessage[]>;
  selectedId: string | null;
};

// Sem simulação: ninguém de exemplo. Perfis reais vêm das contas
// (Supabase); até lá a busca não encontra ninguém e não há pedidos.
export const EXAMPLE_PROFILES: FriendProfile[] = [];

// IDs das pessoas simuladas antigas: saem do estado salvo de quem já
// abriu o app, pra não sobrar pedido/amigo inventado.
const SIMULATED_IDS = new Set(["spellsinger#3431", "nozes#4666", "gacs#3124", "rafa#2048"]);

export function profileById(id: string): FriendProfile | undefined {
  return EXAMPLE_PROFILES.find((p) => p.id === id.toLowerCase());
}

/** Estado inicial: um pedido recebido de exemplo, igual ao print. */
export function defaultFriendsState(outgoing: FriendProfile[] = []): FriendsState {
  const seen = new Set<string>();
  const cleanOutgoing = outgoing.filter((p) => {
    if (seen.has(p.id) || SIMULATED_IDS.has(p.id)) return false;
    seen.add(p.id);
    return true;
  });
  return {
    incoming: [],
    outgoing: cleanOutgoing,
    friends: [],
    messages: {},
    selectedId: null,
  };
}

function isProfile(value: unknown): value is FriendProfile {
  if (!value || typeof value !== "object") return false;
  const p = value as Record<string, unknown>;
  return (
    typeof p.id === "string" &&
    p.id.trim() !== "" &&
    typeof p.name === "string" &&
    p.name.trim() !== "" &&
    typeof p.tag === "string" &&
    p.tag.trim() !== "" &&
    typeof p.online === "boolean"
  );
}

function profileList(value: unknown): FriendProfile[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: FriendProfile[] = [];
  for (const p of value) {
    if (!isProfile(p)) continue;
    // id é nome#tag em minúsculas; normaliza pra "Nozes#4666" salvo não
    // virar uma segunda pessoa além de "nozes#4666".
    const id = p.id.toLowerCase();
    if (seen.has(id)) continue;
    seen.add(id);
    // Reconstrói limpo: activity inválida (ex.: objeto) derrubaria a tela
    // ao renderizar, e campos extras não têm por que persistir.
    out.push({
      id,
      name: p.name,
      tag: p.tag,
      online: p.online,
      ...(typeof p.activity === "string" && p.activity ? { activity: p.activity } : {}),
    });
  }
  return out;
}

function messageMap(value: unknown): Record<string, FriendMessage[]> {
  if (!value || typeof value !== "object") return {};
  const out: Record<string, FriendMessage[]> = {};
  for (const [key, list] of Object.entries(value as Record<string, unknown>)) {
    if (!Array.isArray(list)) continue;
    // Chave acompanha o id normalizado do perfil; chaves que só diferem
    // pela caixa ("Nozes#4666" × "nozes#4666") são a mesma conversa.
    const id = key.toLowerCase();
    const seen = new Set((out[id] ?? []).map((m) => m.id));
    const clean = list.filter((m): m is FriendMessage => {
      if (!m || typeof m !== "object") return false;
      const msg = m as Record<string, unknown>;
      if (
        typeof msg.id !== "string" ||
        seen.has(msg.id) ||
        (msg.from !== "me" && msg.from !== "friend") ||
        typeof msg.text !== "string" ||
        msg.text.trim() === "" ||
        // 1e999 no JSON vira Infinity e a hora renderiza "Invalid Date".
        typeof msg.at !== "number" ||
        !Number.isFinite(msg.at)
      ) {
        return false;
      }
      seen.add(msg.id);
      return true;
    });
    out[id] = [...(out[id] ?? []), ...clean].sort((a, b) => a.at - b.at);
  }
  return out;
}

/** Lê o estado salvo; qualquer problema = estado inicial (com migração). */
export function parseFriendsState(
  raw: string | null,
  legacyRaw: string | null = null,
): FriendsState {
  if (!raw) {
    // Migra os pedidos enviados pela tela antiga (lista de "nome#tag").
    let outgoing: FriendProfile[] = [];
    try {
      const legacy = legacyRaw ? (JSON.parse(legacyRaw) as unknown) : [];
      if (Array.isArray(legacy)) {
        outgoing = legacy
          .filter((t): t is string => typeof t === "string")
          .map((t) => profileById(t))
          .filter((p): p is FriendProfile => Boolean(p));
      }
    } catch {
      outgoing = [];
    }
    return defaultFriendsState(outgoing);
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    // "null", "123", "[]" etc. não são um estado salvo: volta pro inicial
    // (sem isso o pedido de exemplo sumia como se tivesse sido recusado).
    // Um estado legítimo com incoming: [] continua respeitado.
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return defaultFriendsState();
    }
    const saved = parsed as Record<string, unknown>;
    const friends = profileList(saved.friends).filter((p) => !SIMULATED_IDS.has(p.id));
    // Um perfil só pode estar numa lista: amigo ganha de pedido recebido,
    // que ganha de pedido enviado (senão a tela mostra aceitar/cancelar
    // pra quem já é amigo).
    const friendIds = new Set(friends.map((f) => f.id));
    const incoming = profileList(saved.incoming).filter((p) => !friendIds.has(p.id) && !SIMULATED_IDS.has(p.id));
    const incomingIds = new Set(incoming.map((p) => p.id));
    const outgoing = profileList(saved.outgoing).filter(
      (p) => !friendIds.has(p.id) && !incomingIds.has(p.id) && !SIMULATED_IDS.has(p.id),
    );
    const selectedId =
      typeof saved.selectedId === "string" &&
      friends.some((f) => f.id === saved.selectedId.toLowerCase())
        ? saved.selectedId.toLowerCase()
        : null;
    return {
      incoming,
      outgoing,
      friends,
      messages: Object.fromEntries(Object.entries(messageMap(saved.messages)).filter(([id]) => !SIMULATED_IDS.has(id))),
      selectedId,
    };
  } catch {
    return defaultFriendsState();
  }
}

/* ---------- Transições puras (testáveis, sem storage) ---------- */

export function acceptRequest(state: FriendsState, id: string): FriendsState {
  const profile = state.incoming.find((p) => p.id === id);
  if (!profile) return state;
  return {
    ...state,
    incoming: state.incoming.filter((p) => p.id !== id),
    outgoing: state.outgoing.filter((p) => p.id !== id),
    friends: state.friends.some((f) => f.id === id)
      ? state.friends
      : [...state.friends, profile],
    selectedId: id,
  };
}

/**
 * Simulação (sem contas ainda): o perfil de exemplo aceita o pedido
 * que você enviou. Com contas de verdade, quem aceita é a outra pessoa
 * no servidor — esta transição sai junto com a simulação.
 */
export function acceptOutgoingRequest(state: FriendsState, id: string): FriendsState {
  const profile = state.outgoing.find((p) => p.id === id);
  if (!profile) return state;
  return {
    ...state,
    incoming: state.incoming.filter((p) => p.id !== id),
    outgoing: state.outgoing.filter((p) => p.id !== id),
    friends: state.friends.some((f) => f.id === id)
      ? state.friends
      : [...state.friends, profile],
    selectedId: id,
  };
}

export function declineRequest(state: FriendsState, id: string): FriendsState {
  if (!state.incoming.some((p) => p.id === id)) return state;
  return { ...state, incoming: state.incoming.filter((p) => p.id !== id) };
}

export function sendRequest(state: FriendsState, profile: FriendProfile): FriendsState {
  if (
    state.friends.some((f) => f.id === profile.id) ||
    state.outgoing.some((p) => p.id === profile.id) ||
    state.incoming.some((p) => p.id === profile.id)
  ) {
    return state;
  }
  return { ...state, outgoing: [...state.outgoing, profile] };
}

export function cancelRequest(state: FriendsState, id: string): FriendsState {
  if (!state.outgoing.some((p) => p.id === id)) return state;
  return { ...state, outgoing: state.outgoing.filter((p) => p.id !== id) };
}

export function unfriend(state: FriendsState, id: string): FriendsState {
  if (!state.friends.some((f) => f.id === id)) return state;
  const messages = { ...state.messages };
  delete messages[id];
  return {
    ...state,
    friends: state.friends.filter((f) => f.id !== id),
    messages,
    selectedId: state.selectedId === id ? null : state.selectedId,
  };
}

let messageSeq = 0;

export function appendMessage(
  state: FriendsState,
  friendId: string,
  text: string,
  at: number = Date.now(),
): FriendsState {
  const clean = text.trim();
  if (!clean || !state.friends.some((f) => f.id === friendId)) return state;
  const message: FriendMessage = {
    // Sequencial garante id único mesmo com duas mensagens no mesmo ms
    // (id repetido quebra a key da lista).
    id: `${at}-${(++messageSeq).toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    from: "me",
    text: clean,
    at,
  };
  return {
    ...state,
    messages: {
      ...state.messages,
      [friendId]: [...(state.messages[friendId] ?? []), message],
    },
  };
}

/* ---------- Storage + hook reativo ---------- */

function readRaw(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

// Cache do snapshot: useSyncExternalStore exige a mesma referência
// enquanto nada mudou, senão entra em loop de render.
let cachedKey: string | undefined;
let cachedState: FriendsState = defaultFriendsState();

function storageSnapshot(): { raw: string | null; legacy: string | null; key: string } {
  const raw = readRaw(FRIENDS_STORAGE_KEY);
  const legacy = raw ? null : readRaw(LEGACY_REQUESTS_KEY);
  return { raw, legacy, key: JSON.stringify([raw, legacy]) };
}

export function getFriendsState(): FriendsState {
  // Logado e já carregado do Supabase: o banco manda, não o local.
  if (remote && remote.userId === getStoredSession()?.user.id) return remote.state;
  const { raw, legacy, key } = storageSnapshot();
  if (key !== cachedKey) {
    cachedKey = key;
    cachedState = parseFriendsState(raw, legacy);
  }
  return cachedState;
}

export function updateFriends(mutator: (state: FriendsState) => FriendsState): void {
  if (typeof window === "undefined") return;
  const next = mutator(getFriendsState());
  // Sem mudança, sem gravar: gravar o estado velho ressuscitaria o que
  // outra aba apagou/mudou e acordaria todas as telas à toa.
  if (next === cachedState) return;
  const serialized = JSON.stringify(next);
  try {
    window.localStorage.setItem(FRIENDS_STORAGE_KEY, serialized);
    // Migração concluída: a chave antiga não pode ressuscitar pedidos
    // se o estado novo um dia for apagado/corrompido.
    window.localStorage.removeItem(LEGACY_REQUESTS_KEY);
    cachedKey = JSON.stringify([serialized, null]);
    cachedState = next;
  } catch {
    /* Storage indisponível (quota/privado): mantém só em memória nesta
       aba. A chave do cache continua sendo a do storage atual, pra
       getFriendsState() devolver este estado em vez de reler o velho e
       desfazer a ação na hora. Se outra aba gravar, a chave muda e o
       estado dela assume. */
    cachedKey = storageSnapshot().key;
    cachedState = next;
  }
  window.dispatchEvent(new Event(FRIENDS_EVENT));
}

function subscribeFriends(onChange: () => void): () => void {
  window.addEventListener(FRIENDS_EVENT, onChange);
  window.addEventListener("storage", onChange);
  ensureRemoteFriends();
  return () => {
    window.removeEventListener(FRIENDS_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

const serverState = defaultFriendsState();

export function useFriendsState(): FriendsState {
  return useSyncExternalStore(subscribeFriends, getFriendsState, () => serverState);
}

/* ---------- Amigos reais (Supabase) ---------- */

type ProfileRow = {
  id: string;
  display_name: string | null;
  tag: string | null;
  avatar_url: string | null;
};
type RequestRow = {
  id: string;
  sender_id: string;
  receiver_id: string;
  status: "pending" | "accepted";
  created_at: string;
};
type MessageRow = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
};

export function profileFromRow(row: ProfileRow): FriendProfile {
  const name = row.display_name?.trim() || "Jogador";
  const tag = row.tag?.trim() || "0000";
  return { id: row.id, userId: row.id, name, tag, online: false };
}

/** Convite/nudge viajam como JSON no body; texto comum vai puro. */
export function encodeMessageBody(message: {
  text: string;
  kind?: "invite" | "nudge";
  game?: FriendMessage["game"];
}): string {
  if (!message.kind) return message.text;
  return JSON.stringify({ vyron: 1, kind: message.kind, text: message.text, game: message.game });
}

export function decodeMessageBody(body: string): {
  text: string;
  kind?: "invite" | "nudge";
  game?: FriendMessage["game"];
} {
  if (!body.startsWith("{")) return { text: body };
  try {
    const parsed = JSON.parse(body) as Record<string, unknown>;
    if (parsed["vyron"] !== 1 || typeof parsed["text"] !== "string") return { text: body };
    const kind = parsed["kind"] === "invite" || parsed["kind"] === "nudge" ? parsed["kind"] : undefined;
    const game = parsed["game"] as FriendMessage["game"] | undefined;
    return {
      text: parsed["text"],
      ...(kind ? { kind } : {}),
      ...(kind === "invite" && game && typeof game.title === "string" && typeof game.cover === "string"
        ? { game }
        : {}),
    };
  } catch {
    return { text: body };
  }
}

/** Monta o estado da tela a partir das linhas do banco (puro, testável). */
export function stateFromRemote(input: {
  me: string;
  requests: RequestRow[];
  profiles: ProfileRow[];
  /** conversation_id -> outro membro (o amigo). */
  conversationFriend: Record<string, string>;
  messages: MessageRow[];
  selectedId: string | null;
}): FriendsState {
  const byId = new Map(input.profiles.map((row) => [row.id, profileFromRow(row)]));
  const incoming: FriendProfile[] = [];
  const outgoing: FriendProfile[] = [];
  const friends: FriendProfile[] = [];
  for (const row of input.requests) {
    const otherId = row.sender_id === input.me ? row.receiver_id : row.sender_id;
    const profile = byId.get(otherId);
    if (!profile) continue;
    if (row.status === "accepted") friends.push(profile);
    else if (row.receiver_id === input.me) incoming.push(profile);
    else outgoing.push(profile);
  }
  const friendIds = new Set(friends.map((f) => f.id));
  const messages: Record<string, FriendMessage[]> = {};
  for (const row of input.messages) {
    const friendId = input.conversationFriend[row.conversation_id];
    if (!friendId || !friendIds.has(friendId)) continue;
    const decoded = decodeMessageBody(row.body);
    (messages[friendId] ??= []).push({
      id: row.id,
      from: row.sender_id === input.me ? "me" : "friend",
      text: decoded.text,
      at: Date.parse(row.created_at) || 0,
      ...(decoded.kind ? { kind: decoded.kind } : {}),
      ...(decoded.game ? { game: decoded.game } : {}),
    });
  }
  for (const list of Object.values(messages)) list.sort((a, b) => a.at - b.at);
  const byName = (a: FriendProfile, b: FriendProfile) => a.name.localeCompare(b.name);
  return {
    incoming: incoming.sort(byName),
    outgoing: outgoing.sort(byName),
    friends: friends.sort(byName),
    messages,
    selectedId:
      input.selectedId && friendIds.has(input.selectedId) ? input.selectedId : null,
  };
}

type RemoteFriends = {
  userId: string;
  state: FriendsState;
  /** friend userId -> conversation_id já aberta. */
  conversations: Map<string, string>;
  signature: string;
};

let remote: RemoteFriends | null = null;
let remoteTimer: number | undefined;
let remoteStartedFor: string | null = null;
let refreshing = false;
let refreshQueued = false;
let lastRemoteFetch = 0;
/** Mensagens minhas ainda não confirmadas pelo banco (otimistas). */
const pendingMessages = new Map<string, FriendMessage[]>();

/** Junta otimistas ao estado do banco, sem duplicar a já confirmada. */
export function mergePendingMessages(
  state: FriendsState,
  pending: ReadonlyMap<string, readonly FriendMessage[]>,
): FriendsState {
  let messages = state.messages;
  for (const [friendId, list] of pending) {
    const current = messages[friendId] ?? [];
    const extra = list.filter(
      (item) =>
        !current.some(
          (saved) =>
            saved.id === item.id ||
            (saved.from === "me" &&
              saved.text === item.text &&
              saved.kind === item.kind &&
              Math.abs(saved.at - item.at) < 120_000),
        ),
    );
    if (!extra.length) continue;
    if (messages === state.messages) messages = { ...state.messages };
    messages[friendId] = [...current, ...extra].sort((a, b) => a.at - b.at);
  }
  return messages === state.messages ? state : { ...state, messages };
}

function prunePending(state: FriendsState) {
  for (const [friendId, list] of pendingMessages) {
    const current = state.messages[friendId] ?? [];
    const left = list.filter(
      (item) =>
        !current.some(
          (saved) =>
            saved.from === "me" &&
            saved.text === item.text &&
            saved.kind === item.kind &&
            Math.abs(saved.at - item.at) < 120_000,
        ),
    );
    if (left.length) pendingMessages.set(friendId, left);
    else pendingMessages.delete(friendId);
  }
}

export function isRemoteFriends(): boolean {
  return Boolean(supabaseConfigured && getStoredSession());
}

function notifyFriends() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(FRIENDS_EVENT));
}

async function fetchRemoteFriends(me: string): Promise<void> {
  if (refreshing) {
    refreshQueued = true;
    return;
  }
  refreshing = true;
  lastRemoteFetch = Date.now();
  try {
    const [requests, mine] = await Promise.all([
      supabaseRest<RequestRow[]>(
        `friend_requests?select=id,sender_id,receiver_id,status,created_at&or=(sender_id.eq.${me},receiver_id.eq.${me})&order=created_at.asc`,
      ),
      supabaseRest<Array<{ conversation_id: string }>>(
        `conversation_members?select=conversation_id&user_id=eq.${me}`,
      ),
    ]);
    const otherIds = [
      ...new Set(
        requests.map((row) => (row.sender_id === me ? row.receiver_id : row.sender_id)),
      ),
    ];
    const profilesPromise = otherIds.length
      ? supabaseRest<ProfileRow[]>("rpc/perfis_publicos", {
          method: "POST",
          body: { ids: otherIds },
        })
      : Promise.resolve([] as ProfileRow[]);
    const conversationFriend: Record<string, string> = {};
    const conversations = new Map<string, string>();
    let messages: MessageRow[] = [];
    if (mine.length) {
      const convIds = mine.map((row) => row.conversation_id);
      const members = await supabaseRest<Array<{ conversation_id: string; user_id: string }>>(
        `conversation_members?select=conversation_id,user_id&conversation_id=in.(${convIds.join(",")})`,
      );
      for (const member of members) {
        if (member.user_id === me) continue;
        conversationFriend[member.conversation_id] = member.user_id;
        conversations.set(member.user_id, member.conversation_id);
      }
      messages = await supabaseRest<MessageRow[]>(
        `messages?select=id,conversation_id,sender_id,body,created_at&conversation_id=in.(${convIds.join(",")})&order=created_at.asc&limit=1000`,
      );
    }
    const profiles = await profilesPromise;
    const selectedId = remote?.userId === me ? remote.state.selectedId : null;
    const fromDb = stateFromRemote({
      me,
      requests,
      profiles,
      conversationFriend,
      messages,
      selectedId,
    });
    prunePending(fromDb);
    const state = mergePendingMessages(fromDb, pendingMessages);
    const signature = JSON.stringify(state);
    if (remote?.userId === me && remote.signature === signature) {
      remote.conversations = conversations;
      return;
    }
    remote = { userId: me, state, conversations, signature };
    notifyFriends();
  } catch {
    // Sem SQL rodado/sem internet: mantém o que tinha (ou o local).
  } finally {
    refreshing = false;
    if (refreshQueued) {
      refreshQueued = false;
      void fetchRemoteFriends(me);
    }
  }
}

/** Liga o poll quando há sessão; desliga e limpa ao sair da conta. */
export function ensureRemoteFriends(): void {
  if (typeof window === "undefined" || !supabaseConfigured) return;
  const me = getStoredSession()?.user.id ?? null;
  if (remoteStartedFor === me) return;
  remoteStartedFor = me;
  window.clearInterval(remoteTimer);
  remoteTimer = undefined;
  if (!me) {
    pendingMessages.clear();
    if (remote) {
      remote = null;
      notifyFriends();
    }
    return;
  }
  void fetchRemoteFriends(me);
  // Chat aberto: confere a cada 1s. Fora dele, a cada 4s.
  remoteTimer = window.setInterval(() => {
    const chatOpen = Boolean(remote?.state.selectedId);
    if (chatOpen || Date.now() - lastRemoteFetch >= 4000) void fetchRemoteFriends(me);
  }, 1000);
}

if (typeof window !== "undefined") {
  window.addEventListener("vyron:auth-changed", () => {
    remoteStartedFor = null;
    ensureRemoteFriends();
  });
}

async function refreshRemote(): Promise<void> {
  const me = getStoredSession()?.user.id;
  if (me) await fetchRemoteFriends(me);
}

/** Busca pessoas do Vyron por nome ou nome#tag (RPC, sem expor e-mail). */
export async function searchFriendProfiles(query: string): Promise<FriendProfile[]> {
  const term = query.trim();
  if (!term || !isRemoteFriends()) return [];
  const rows = await supabaseRest<ProfileRow[]>("rpc/buscar_perfis", {
    method: "POST",
    body: { termo: term },
  });
  return rows.map(profileFromRow);
}

function requestRowWith(friendId: string): Promise<RequestRow[]> {
  const me = getStoredSession()?.user.id ?? "";
  return supabaseRest<RequestRow[]>(
    `friend_requests?select=id,sender_id,receiver_id,status,created_at&or=(and(sender_id.eq.${me},receiver_id.eq.${friendId}),and(sender_id.eq.${friendId},receiver_id.eq.${me}))`,
  );
}

export async function sendFriendRequestRemote(profile: FriendProfile): Promise<void> {
  const me = getStoredSession()?.user.id;
  const other = profile.userId ?? profile.id;
  if (!me || other === me) return;
  const existing = await requestRowWith(other);
  const reverse = existing.find((row) => row.sender_id === other && row.status === "pending");
  if (reverse) {
    // A pessoa já tinha te pedido: enviar de volta = aceitar.
    await acceptFriendRequestRemote(other);
    return;
  }
  if (existing.length) return;
  await supabaseRest("friend_requests", {
    method: "POST",
    body: { sender_id: me, receiver_id: other },
    prefer: "return=minimal",
  });
  await refreshRemote();
}

export async function acceptFriendRequestRemote(friendId: string): Promise<void> {
  const me = getStoredSession()?.user.id;
  if (!me) return;
  await supabaseRest(
    `friend_requests?sender_id=eq.${friendId}&receiver_id=eq.${me}&status=eq.pending`,
    { method: "PATCH", body: { status: "accepted" }, prefer: "return=minimal" },
  );
  if (remote) {
    remote = {
      ...remote,
      state: { ...remote.state, selectedId: friendId },
      signature: "",
    };
  }
  await refreshRemote();
}

/** Recusar, cancelar e desfazer apagam a linha (dá pra pedir de novo depois). */
export async function removeFriendRelationRemote(friendId: string): Promise<void> {
  const me = getStoredSession()?.user.id;
  if (!me) return;
  await supabaseRest(
    `friend_requests?or=(and(sender_id.eq.${me},receiver_id.eq.${friendId}),and(sender_id.eq.${friendId},receiver_id.eq.${me}))`,
    { method: "DELETE", prefer: "return=minimal" },
  );
  await refreshRemote();
}

export function selectFriendRemote(id: string | null): void {
  if (!remote || remote.state.selectedId === id) return;
  remote = { ...remote, state: { ...remote.state, selectedId: id }, signature: "" };
  notifyFriends();
}

export async function sendFriendMessageRemote(
  friendId: string,
  message: { text: string; kind?: "invite" | "nudge"; game?: FriendMessage["game"] },
  clientId?: string,
): Promise<void> {
  const me = getStoredSession()?.user.id;
  const text = message.text.trim();
  if (!me || !text) return;
  // Otimista: aparece na tela no clique, antes de qualquer rede.
  const optimistic: FriendMessage = {
    id: clientId ?? `pending-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    from: "me",
    text,
    at: Date.now(),
    ...(message.kind ? { kind: message.kind } : {}),
    ...(message.game ? { game: message.game } : {}),
  };
  pendingMessages.set(friendId, [...(pendingMessages.get(friendId) ?? []), optimistic]);
  if (remote?.userId === me) {
    remote = { ...remote, state: mergePendingMessages(remote.state, pendingMessages), signature: "" };
    notifyFriends();
  }
  try {
  let conversationId = remote?.conversations.get(friendId);
  if (!conversationId) {
    // RPC cria (ou acha) a conversa 1x1 — só entre amigos aceitos.
    conversationId = await supabaseRest<string>("rpc/abrir_conversa", {
      method: "POST",
      body: { outro: friendId },
    });
    remote?.conversations.set(friendId, conversationId);
  }
  await supabaseRest("messages", {
    method: "POST",
    body: {
      conversation_id: conversationId,
      sender_id: me,
      body: encodeMessageBody({ ...message, text }),
    },
    prefer: "return=minimal",
  });
  } catch (error) {
    // Não gravou: tira a otimista pra não fingir que enviou.
    const left = (pendingMessages.get(friendId) ?? []).filter((item) => item.id !== optimistic.id);
    if (left.length) pendingMessages.set(friendId, left);
    else pendingMessages.delete(friendId);
    if (remote?.userId === me) {
      remote = {
        ...remote,
        state: {
          ...remote.state,
          messages: {
            ...remote.state.messages,
            [friendId]: (remote.state.messages[friendId] ?? []).filter((item) => item.id !== optimistic.id),
          },
        },
        signature: "",
      };
      notifyFriends();
    }
    throw error;
  }
  // Confirmação em segundo plano; a otimista já está na tela e o poll
  // de 1s do chat aberto troca ela pela linha do banco sem duplicar.
  void refreshRemote();
}
