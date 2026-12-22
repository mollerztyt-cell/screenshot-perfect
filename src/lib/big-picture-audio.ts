// Desbloqueio de áudio do Big Picture.
//
// Navegador bloqueia autoplay com som, e na prévia (iframe) o gesto de
// abrir não "conta" quando a intro tenta tocar depois da navegação.
// Então o desbloqueio acontece no clique real em "Big Picture" no menu
// lateral: AudioContext criado/retomado + um elemento de mídia tocado
// dentro do gesto. O contexto fica vivo (mesmo documento, SPA) e a
// intro sabe que pode começar com som.

type AudioContextCtor = typeof AudioContext;

let sharedContext: AudioContext | null = null;
let unlockedAt = 0;
let primer: HTMLAudioElement | null = null;

// WAV silencioso de ~0,05s: tocar um elemento de mídia dentro do gesto
// é o que alguns navegadores/iframes exigem pra liberar som depois.
const SILENT_WAV =
  "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";

function defaultContextCtor(): AudioContextCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as Window & { webkitAudioContext?: AudioContextCtor };
  return window.AudioContext ?? w.webkitAudioContext ?? null;
}

/** Contexto compartilhado (intro + tick de navegação). */
export function getBigPictureAudioContext(): AudioContext | null {
  if (sharedContext && sharedContext.state !== "closed") return sharedContext;
  const Ctor = defaultContextCtor();
  if (!Ctor) return null;
  try {
    sharedContext = new Ctor();
  } catch {
    sharedContext = null;
  }
  return sharedContext;
}

export type UnlockDeps = {
  now?: number;
  createContext?: () => AudioContext | null;
  primeMedia?: () => void;
};

function primeMediaElement() {
  try {
    primer?.pause();
    primer = new Audio(SILENT_WAV);
    primer.volume = 0.01;
    void primer
      .play()
      .then(() => primer?.pause())
      .catch(() => {});
  } catch {
    // sem mídia, o AudioContext ainda pode destravar
  }
}

/**
 * Chamar SINCRONAMENTE dentro do gesto (clique/tecla) que abre o
 * Big Picture. Retorna true se o desbloqueio foi disparado.
 */
export function unlockBigPictureAudio(deps: UnlockDeps = {}): boolean {
  const now = deps.now ?? Date.now();
  let ok = false;
  try {
    const ctx = deps.createContext ? deps.createContext() : getBigPictureAudioContext();
    if (ctx) {
      if (!deps.createContext) sharedContext = ctx;
      void ctx.resume().catch(() => {});
      // Buffer silencioso: garante que o contexto realmente roda
      // dentro do gesto, não só promete retomar.
      const buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
      ok = true;
    }
  } catch {
    ok = false;
  }
  try {
    (deps.primeMedia ?? primeMediaElement)();
    ok = true;
  } catch {
    // mantém o resultado do AudioContext
  }
  if (ok) unlockedAt = now;
  return ok;
}

/** Houve desbloqueio recente (gesto de abrir) pra intro usar? */
export function bigPictureAudioUnlocked(now: number = Date.now(), maxAgeMs = 20_000): boolean {
  return unlockedAt > 0 && now - unlockedAt <= maxAgeMs;
}

/** Só pros testes: zera o estado do módulo. */
export function resetBigPictureAudioForTests() {
  sharedContext = null;
  unlockedAt = 0;
  primer?.pause();
  primer = null;
}
