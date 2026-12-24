import { useSyncExternalStore } from "react";

/**
 * Amigos nesta fase (site, sem contas): pedidos, amizades, conversa
 * selecionada e mensagens ficam no localStorage deste navegador.
 * Quando as contas chegarem (Supabase), este módulo é o ponto de troca:
 * a tela só lê `useFriendsState()` e chama as ações abaixo.
 */
export const FRIENDS_STORAGE_KEY = "vyron.friends.v1";
const LEGACY_REQUESTS_KEY = "vyron.friendRequests";
const FRIENDS_EVENT = "vyron:friends-changed";

export type FriendProfile = {
  /** nome#tag em minúsculas — chave estável do perfil. */
  id: string;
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
  return () => {
    window.removeEventListener(FRIENDS_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

const serverState = defaultFriendsState();

export function useFriendsState(): FriendsState {
  return useSyncExternalStore(subscribeFriends, getFriendsState, () => serverState);
}
