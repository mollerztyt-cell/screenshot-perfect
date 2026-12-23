import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { getBigPictureAudioContext } from "@/lib/big-picture-audio";
import { rooms } from "@/lib/data";
import {
  EXAMPLE_PROFILES,
  acceptOutgoingRequest,
  getFriendsState,
  updateFriends,
  type FriendMessage,
  type FriendProfile,
} from "@/lib/friends";
import { exampleInstalledGame } from "@/lib/installed-games";
import { getSettings } from "@/lib/settings";

/**
 * O que ainda não vem de servidor: o jogo de cada perfil de exemplo, a
 * frase dele e as respostas simuladas. Com contas de verdade, este
 * arquivo é o que sai; as telas só leem as funções daqui.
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

const roomGame = (host: string, name: string): FriendGame => {
  const room = rooms.find((item) => item.host === host);
  return { title: room?.game ?? name, name, cover: room?.cover ?? "" };
};

const warriors = exampleInstalledGame();

const SHOWS: Record<string, FriendShow> = {
  "nozes#4666": {
    game: roomGame("Nozes", "Mario Party Jamboree"),
    when: "há 40 min",
    motto: "só mais uma partida",
    focus: "92%",
    replies: [
      "kkkkk boa",
      "Tô numa partida aqui, já te respondo direito",
      "Depois me passa esse jogo",
    ],
  },
  "gacs#3124": {
    game: roomGame("Gacs", "Naruto Storm Connections"),
    when: "há 15 min",
    motto: "treinando pro x1",
    replies: ["Opa, de boa?", "Só mais essa luta e eu vou", "Fechou"],
  },
  "rafa#2048": {
    game: roomGame("Rafa", "Smash Bros. Ultimate"),
    when: "ontem",
    motto: "saudade da locadora",
    replies: [],
  },
  "spellsinger#3431": {
    game: { id: warriors.id, title: warriors.title, name: warriors.title, cover: warriors.cover },
    when: "há 2 dias",
    motto: "zerando os clássicos",
    replies: [],
  },
};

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

const replyTimers = new Map<string, number[]>();
const replyTurn = new Map<string, number>();

function answerTo(profile: FriendProfile, text: string): string {
  if (/\b(bora|jogar|joga|partida|sala)\b/i.test(text)) return "Bora! Me chama pro jogo aí";
  if (/^(oi|opa|e a[ií]|fala|salve|eae|ol[aá])\b/i.test(text.trim())) {
    return "Salve! Tá jogando o quê?";
  }
  const replies = showOf(profile)?.replies ?? [];
  const turn = replyTurn.get(profile.id) ?? 0;
  replyTurn.set(profile.id, turn + 1);
  return replies[turn % replies.length] ?? "Opa!";
}

/**
 * O amigo de exemplo on-line responde. Os tempos ficam fora da tela, pra
 * sair e voltar não deixar a resposta pelo caminho.
 */
export function simulateAnswer(
  profile: FriendProfile,
  to: { kind: "text" | "invite" | "nudge"; text: string; messageId: string },
) {
  if (!profile.online || typeof window === "undefined") return;
  // Mandou outra antes da resposta: ele responde uma vez só, à última.
  for (const timer of replyTimers.get(profile.id) ?? []) window.clearTimeout(timer);
  const answer = () => {
    setTyping(profile.id, false);
    replyTimers.delete(profile.id);
    if (!getFriendsState().friends.some((friend) => friend.id === profile.id)) return;
    if (to.kind === "nudge") {
      addMessage(profile.id, { from: "friend", kind: "nudge", text: "Chamou a sua atenção" });
    } else {
      const text =
        to.kind === "invite" ? "Bora! Abre a sala que eu entro" : answerTo(profile, to.text);
      if (to.kind === "invite") patchMessage(profile.id, to.messageId, { accepted: true });
      addMessage(profile.id, { from: "friend", text });
      friendSound("message");
      if (window.location.pathname !== "/amigos") toast(profile.name, { description: text });
    }
  };
  replyTimers.set(profile.id, [
    window.setTimeout(() => setTyping(profile.id, to.kind !== "nudge"), 700),
    window.setTimeout(answer, to.kind === "nudge" ? 1500 : 2600),
  ]);
}

// Um timer por perfil: reenviar reinicia a contagem em vez de o timer
// velho aceitar o pedido novo antes da hora.
const acceptTimers = new Map<string, number>();

export function simulateAccept(profile: FriendProfile) {
  if (!profile.online || typeof window === "undefined") return;
  window.clearTimeout(acceptTimers.get(profile.id));
  const timer = window.setTimeout(() => {
    acceptTimers.delete(profile.id);
    let accepted = false;
    updateFriends((state) => {
      const next = acceptOutgoingRequest(state, profile.id);
      accepted = next !== state;
      // Não rouba a tela de ninguém: quem está em outra conversa (ou
      // olhando quem joga) continua onde estava; o aviso conta do aceite.
      return accepted ? { ...next, selectedId: state.selectedId } : next;
    });
    if (accepted) {
      friendSound("message");
      toast(`${profile.name} aceitou seu pedido`, { description: "Vocês já podem conversar." });
    }
  }, 3000);
  acceptTimers.set(profile.id, timer);
}

/** Pedido que ficou no meio (recarregou a página) volta a contar. */
export function resumeAccepts(outgoing: readonly FriendProfile[]) {
  for (const profile of outgoing) if (!acceptTimers.has(profile.id)) simulateAccept(profile);
}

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
  const known = new Map(EXAMPLE_PROFILES.map((profile) => [profile.id, profile]));
  for (const friend of friends) known.set(friend.id, friend);
  return [...known.values()].sort((a, b) => Number(b.online) - Number(a.online));
}
