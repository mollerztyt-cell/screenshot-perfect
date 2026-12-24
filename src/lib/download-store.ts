import { useSyncExternalStore } from "react";
import { loadInstalledGames, saveInstalledGames } from "@/lib/installed-games";

// Estado compartilhado do download ativo: a aba Downloads e a sidebar
// (percentual + barrinha no item Downloads) leem daqui, então o download
// continua progredindo mesmo fora da aba.
export const DOWNLOAD_TOTAL_MB = 4198; // 4,1 GB
export const DOWNLOAD_GAME_ID = "god-of-war-ii-ps2";
export const DOWNLOAD_GAME_NAME = "God of War II";
export const DOWNLOAD_GAME_CONSOLE = "PlayStation 2";
// Mesmo jogo/capa do catálogo de PS2. É de propósito um jogo que ainda
// não está em "Meus jogos" (lá os exemplos são RE4 e The Warriors):
// baixar algo que já está instalado não fazia sentido.
export const DOWNLOAD_COVER =
  "https://raw.githubusercontent.com/libretro-thumbnails/Sony_-_PlayStation_2/master/Named_Boxarts/God%20of%20War%20II%20%28USA%29.png";

export type DownloadState = {
  active: boolean;
  paused: boolean;
  completed: boolean;
  downloadedMb: number;
  /** Velocidade (Mbps) dos últimos 90 segundos, 1 ponto por segundo. */
  history: number[];
};

function seedHistory(): number[] {
  // Curva inicial parecida com a referência: sobe, cai no meio, volta a subir,
  // com variação fina ponto a ponto (gráfico serrilhado, não curva lisa).
  return Array.from({ length: 91 }, (_, i) => {
    const t = i / 90;
    const base =
      30 +
      16 * Math.min(1, t * 5) -
      13 * Math.exp(-Math.pow((t - 0.42) / 0.16, 2)) +
      7 * Math.exp(-Math.pow((t - 0.78) / 0.18, 2)) -
      3 * t;
    const noise =
      Math.sin(i * 2.7) * 1.6 + Math.sin(i * 7.3 + 1.7) * 1.1 + Math.sin(i * 13.1) * 0.7;
    return Math.max(24, Math.min(56, base + noise));
  });
}

// Sem simulação: nada baixa sozinho ao abrir. O download só existe
// depois que a pessoa manda baixar (startDownload, ligado ao botão de
// baixar do jogo quando a fonte real entrar no app Windows).
let state: DownloadState = {
  active: false,
  paused: false,
  completed: false,
  downloadedMb: 0,
  history: [],
};

export function startDownload() {
  if (state.active || state.completed) return;
  state = { active: true, paused: false, completed: false, downloadedMb: 0, history: seedHistory() };
  emit();
}

/** Ao chegar em 100%, o jogo entra em "Meus jogos" (uma vez só). */
function registerInstalled() {
  const games = loadInstalledGames();
  if (games.some((g) => g.id === DOWNLOAD_GAME_ID)) return;
  saveInstalledGames([
    {
      id: DOWNLOAD_GAME_ID,
      title: DOWNLOAD_GAME_NAME,
      console: DOWNLOAD_GAME_CONSOLE,
      cover: DOWNLOAD_COVER,
      installedAt: new Date().toISOString(),
    },
    ...games,
  ]);
}

const listeners = new Set<() => void>();
let timer: number | null = null;

function emit() {
  listeners.forEach((fn) => fn());
}

function tick() {
  if (!state.active) {
    stopTimer();
    return;
  }
  if (state.paused) return;
  const last = state.history[state.history.length - 1] ?? 44;
  // Passeio aleatório com retorno à média: variação fina a cada segundo.
  const next = Math.max(
    27,
    Math.min(57, last + (Math.random() - 0.5) * 5.5 + (44 - last) * 0.06),
  );
  const downloadedMb = Math.min(DOWNLOAD_TOTAL_MB, state.downloadedMb + next / 8);
  const completed = downloadedMb >= DOWNLOAD_TOTAL_MB;
  state = {
    ...state,
    active: !completed,
    completed,
    downloadedMb,
    history: [...state.history.slice(-90), completed ? 0 : next],
  };
  if (completed) registerInstalled();
  emit();
}

function stopTimer() {
  if (timer !== null && typeof window !== "undefined") window.clearInterval(timer);
  timer = null;
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  if (timer === null && typeof window !== "undefined") {
    timer = window.setInterval(tick, 1000);
  }
  return () => {
    listeners.delete(fn);
    // Sem ninguém ouvindo, o relógio para (e volta no próximo subscribe).
    if (listeners.size === 0) stopTimer();
  };
}

export function useDownload(): DownloadState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  );
}

/**
 * Só o "terminou": quem assina não re-renderiza a cada segundo do
 * progresso, só quando o download conclui (a caixa cai na estante).
 */
export function useDownloadCompleted(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => state.completed,
    () => state.completed,
  );
}

/**
 * Só o "tem download em andamento" (pausado conta): quem assina não
 * re-renderiza a cada segundo, só quando começa/termina/cancela.
 * É o que "Meus jogos" usa pra mostrar o jogo baixando.
 */
export function useDownloadActive(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => state.active,
    () => state.active,
  );
}

export function toggleDownloadPaused() {
  // Concluído/cancelado não pausa: o estado ficava "pausado" sem download.
  if (!state.active) return;
  state = { ...state, paused: !state.paused };
  emit();
}

export function cancelDownload() {
  if (!state.active) return;
  state = { active: false, paused: false, completed: false, downloadedMb: 0, history: [] };
  emit();
  stopTimer();
}
