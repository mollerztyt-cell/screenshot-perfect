import { useSyncExternalStore } from "react";
import { getBigPictureAudioContext } from "@/lib/big-picture-audio";
import {
  isRemoteFriends,
  sendFriendMessageRemote,
  updateFriends,
  type FriendMessage,
  type FriendProfile,
} from "@/lib/friends";
import { getSettings } from "@/lib/settings";

/**
 * Presença/respostas reais vêm das contas (Supabase). Sem simulação:
 * ninguém jogando, respondendo ou aceitando de mentira.
 */

export type FriendGame = { id?: string; title: string; name: string; cover: string };

export type FriendShow = {
  game: FriendGame;
  /** "há 40 min" pra quem está jogando; "ontem" pra quem já saiu. */
  when: string;
  motto: string;
  /** Que parte da arte deitada mostrar num quadro estreito. */
  focus?: string;
  replies: readonly string[];
};

// Sem simulação: ninguém jogando de exemplo. O jogo de cada amigo
// vem da presença real (contas/Supabase) quando existir.
const SHOWS: Record<string, FriendShow> = {};

export function showOf(profile: FriendProfile): FriendShow | undefined {
  return SHOWS[profile.id];
}

/** Uma linha: "Mario Party Jamboree" ou "Jogou Smash Bros. ontem". */
export function statusOf(profile: FriendProfile): string {
  const show = showOf(profile);
  if (!show) return profile.online ? "On-line" : "Off-line";
  return profile.online ? show.game.name : `Jogou ${show.game.name} ${show.when}`;
}

/* ---------- Conversa ---------- */

export type InvitedGame = { id: string; title: string; console: string; cover: string };

/** Mensagem com o que o convite e o "chamar a atenção" precisam a mais. */
export type ChatMessage = FriendMessage & {
  kind?: "invite" | "nudge";
  game?: InvitedGame;
  accepted?: boolean;
};

/** Convite salvo pode estar pela metade: só vale com título e capa. */
export function invitedGame(message: ChatMessage): InvitedGame | null {
  const game = message.game;
  if (message.kind !== "invite" || !game) return null;
  return typeof game.title === "string" && typeof game.cover === "string" ? game : null;
}

let sequence = 0;

export function addMessage(
  friendId: string,
  message: Pick<ChatMessage, "from" | "text"> & Partial<ChatMessage>,
): string {
  // Logado: a mensagem vai pro Supabase e o poll traz de volta pra tela.
  if (isRemoteFriends() && message.from === "me") {
    const clientId = `pending-${Date.now()}-${(++sequence).toString(36)}`;
    void sendFriendMessageRemote(
      friendId,
      {
        text: message.text,
        ...(message.kind ? { kind: message.kind } : {}),
        ...(message.game ? { game: message.game } : {}),
      },
      clientId,
    ).catch(() => undefined);
    return clientId;
  }
  const at = Date.now();
  const id = `${at}-${(++sequence).toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  updateFriends((state) => {
    if (!state.friends.some((friend) => friend.id === friendId)) return state;
    const list = state.messages[friendId] ?? [];
    return {
      ...state,
      messages: { ...state.messages, [friendId]: [...list, { ...message, id, at }] },
    };
  });
  return id;
}

function patchMessage(friendId: string, messageId: string, patch: Partial<ChatMessage>) {
  updateFriends((state) => {
    const list = state.messages[friendId];
    if (!list?.some((item) => item.id === messageId)) return state;
    return {
      ...state,
      messages: {
        ...state.messages,
        [friendId]: list.map((item) => (item.id === messageId ? { ...item, ...patch } : item)),
      },
    };
  });
}

/* ---------- Quem está digitando ---------- */

let typing: ReadonlySet<string> = new Set();
const typingListeners = new Set<() => void>();

function setTyping(id: string, on: boolean) {
  if (typing.has(id) === on) return;
  const next = new Set(typing);
  if (on) next.add(id);
  else next.delete(id);
  typing = next;
  typingListeners.forEach((listener) => listener());
}

const nobody: ReadonlySet<string> = new Set();

export function useTyping(): ReadonlySet<string> {
  return useSyncExternalStore(
    (listener) => {
      typingListeners.add(listener);
      return () => typingListeners.delete(listener);
    },
    () => typing,
    () => nobody,
  );
}

/* ---------- Respostas simuladas ---------- */

/** Sem simulação: resposta/aceite só vêm da outra pessoa, pelo servidor. */
export function simulateAnswer(
  _profile: FriendProfile,
  _to: { kind: "text" | "invite" | "nudge"; text: string; messageId: string },
) {}

export function simulateAccept(_profile: FriendProfile) {}

export function resumeAccepts(_outgoing: readonly FriendProfile[]) {}

/* ---------- Lidas ---------- */

const READ_KEY = "vyron.friends.read.v1";
const MOTTO_KEY = "vyron.friends.motto.v1";

function readStore(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStore(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Sem armazenamento: vale só nesta visita.
  }
}

export function loadRead(): Record<string, number> {
  try {
    const saved: unknown = JSON.parse(readStore(READ_KEY) ?? "{}");
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) return {};
    return Object.fromEntries(
      Object.entries(saved).filter((entry): entry is [string, number] => Number.isFinite(entry[1])),
    );
  } catch {
    return {};
  }
}

export function saveRead(read: Record<string, number>) {
  writeStore(READ_KEY, JSON.stringify(read));
}

export const loadMotto = () => readStore(MOTTO_KEY) ?? "";
export const saveMotto = (motto: string) => writeStore(MOTTO_KEY, motto);

/* ---------- Sons ---------- */

/** Batidinha do "chamar a atenção" e o toque de mensagem nova. */
export function friendSound(sound: "nudge" | "message") {
  try {
    if (!getSettings().interfaceSounds) return;
    const audio = getBigPictureAudioContext();
    if (!audio) return;
    // O navegador só solta som depois de algum clique na página.
    if (audio.state !== "running") {
      if (navigator.userActivation?.hasBeenActive === false) return;
      void audio.resume();
    }
    const notes =
      sound === "nudge"
        ? [
            { at: 0, from: 190, to: 95, for: 0.12, gain: 0.22 },
            { at: 0.13, from: 190, to: 95, for: 0.12, gain: 0.22 },
            { at: 0.26, from: 240, to: 110, for: 0.18, gain: 0.24 },
          ]
        : [
            { at: 0, from: 660, to: 660, for: 0.1, gain: 0.05 },
            { at: 0.09, from: 880, to: 880, for: 0.2, gain: 0.05 },
          ];
    for (const note of notes) {
      const start = audio.currentTime + 0.01 + note.at;
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      tone.type = "triangle";
      tone.frequency.setValueAtTime(note.from, start);
      tone.frequency.exponentialRampToValueAtTime(note.to, start + note.for);
      volume.gain.setValueAtTime(0.0001, start);
      volume.gain.exponentialRampToValueAtTime(note.gain, start + 0.012);
      volume.gain.exponentialRampToValueAtTime(0.0001, start + note.for);
      tone.connect(volume).connect(audio.destination);
      tone.start(start);
      tone.stop(start + note.for + 0.02);
    }
  } catch {
    // Sem áudio, a tela segue igual.
  }
}

/** Todo mundo que dá pra encontrar: quem está jogando vem primeiro. */
export function everyone(friends: readonly FriendProfile[]): FriendProfile[] {
  return [...friends].sort((a, b) => Number(b.online) - Number(a.online));
}
