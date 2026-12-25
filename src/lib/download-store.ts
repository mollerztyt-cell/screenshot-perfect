import { useSyncExternalStore } from "react";
import { resolveGameDownload } from "@/lib/game-files";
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
  totalMb: number;
  gameId: string;
  gameName: string;
  gameConsole: string;
  cover: string;
  error: string;
  native: boolean;
  /** Velocidade (Mbps) dos últimos 90 segundos, 1 ponto por segundo. */
  history: number[];
};

export type DownloadGameInput = {
  id: string;
  title: string;
  platform?: string;
  console?: string;
  consoleKey?: string;
  cover?: string;
  downloadUrl?: string;
  url?: string;
  sha256?: string;
  sizeBytes?: number;
  format?: string;
};

type NativeProgress = {
  id: string; title: string; console: string; cover: string;
  status: string; active: boolean; paused: boolean; completed: boolean;
  downloadedBytes: number; totalBytes: number; speedBps: number; error?: string;
};
type DownloadsBridge = {
  start: (game: DownloadGameInput & { downloadUrl: string }) => Promise<NativeProgress>;
  pause: (id: string) => Promise<NativeProgress>;
  resume: (id: string) => Promise<NativeProgress>;
  cancel: (id: string) => Promise<NativeProgress>;
  list: () => Promise<NativeProgress[]>;
  onProgress: (listener: (progress: NativeProgress) => void) => () => void;
};
const bridge = (): DownloadsBridge | undefined =>
  typeof window === "undefined"
    ? undefined
    : (window as { vyronDesktop?: { downloads?: DownloadsBridge } }).vyronDesktop?.downloads;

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
const idleState = (): DownloadState => ({
  active: false, paused: false, completed: false, downloadedMb: 0,
  totalMb: DOWNLOAD_TOTAL_MB, gameId: DOWNLOAD_GAME_ID,
  gameName: DOWNLOAD_GAME_NAME, gameConsole: DOWNLOAD_GAME_CONSOLE,
  cover: DOWNLOAD_COVER, error: "", native: false, history: [],
});
let state: DownloadState = idleState();

export async function startDownload(game?: DownloadGameInput): Promise<boolean> {
  if (state.active) return true;
  if (!game) {
    // Fallback atual (web/sem jogo): fluxo de exemplo existente.
    state = { ...idleState(), active: true, history: seedHistory() };
    emit();
    return true;
  }
  const base = {
    ...idleState(), gameId: game.id, gameName: game.title,
    gameConsole: game.console || game.platform || "", cover: game.cover || DOWNLOAD_COVER,
    native: Boolean(bridge()),
  };
  const native = bridge();
  if (!native) {
    state = { ...base, error: "Download de jogo só no app Windows do Vyron." };
    emit();
    return false;
  }
  state = { ...base, active: true };
  emit();
  try {
    // Link direto só quando o painel cadastrou um (jogo do dono). O
    // caminho normal: o servidor confere o plano e assina uma URL
    // curta a partir da tabela game_files — o link permanente não
    // fica no app.
    const direct = (game.downloadUrl || game.url || "").trim();
    const resolved = direct
      ? { downloadUrl: direct, sha256: game.sha256, sizeBytes: game.sizeBytes, format: game.format }
      : await resolveGameDownload(game);
    applyNative(await native.start({
      ...game,
      downloadUrl: resolved.downloadUrl,
      ...(resolved.sha256 ? { sha256: resolved.sha256 } : {}),
      ...(resolved.sizeBytes ? { sizeBytes: resolved.sizeBytes } : {}),
      ...(resolved.format ? { format: resolved.format } : {}),
    }));
    return true;
  } catch (error) {
    state = { ...base, error: error instanceof Error ? error.message : "Não consegui começar o download." };
    emit();
    return false;
  }
}

function applyNative(progress: NativeProgress) {
  if (progress.status === "cancelled") {
    state = idleState();
    emit();
    return;
  }
  const speedMbps = ((progress.speedBps || 0) * 8) / 1_000_000;
  const completed = progress.completed || progress.status === "completed";
  state = {
    active: progress.active,
    paused: progress.paused,
    completed,
    downloadedMb: progress.downloadedBytes / 1_000_000,
    totalMb: progress.totalBytes ? progress.totalBytes / 1_000_000 : state.totalMb,
    gameId: progress.id,
    gameName: progress.title || state.gameName,
    gameConsole: progress.console || state.gameConsole,
    cover: progress.cover || state.cover,
    error: progress.error || "",
    native: true,
    history: [...state.history.slice(-90), progress.active && !progress.paused ? speedMbps : 0],
  };
  if (completed) registerInstalled();
  emit();
}

let bridgeReady = false;
function watchBridge() {
  const native = bridge();
  if (!native || bridgeReady) return;
  bridgeReady = true;
  native.onProgress(applyNative);
  void native.list().then((jobs) => {
    const job = jobs.find((item) => item.active || item.paused) || jobs[jobs.length - 1];
    if (job && !state.active) applyNative(job);
  }).catch(() => {});
}

/** Ao chegar em 100%, o jogo entra em "Meus jogos" (uma vez só). */
function registerInstalled() {
  const games = loadInstalledGames();
  if (games.some((g) => g.id === state.gameId)) return;
  saveInstalledGames([
    {
      id: state.gameId,
      title: state.gameName,
      console: state.gameConsole,
      cover: state.cover,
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
  if (state.native) return; // progresso real vem do processo principal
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
  const downloadedMb = Math.min(state.totalMb, state.downloadedMb + next / 8);
  const completed = downloadedMb >= state.totalMb;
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
  watchBridge();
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
  if (!state.active && !state.paused) return;
  const native = bridge();
  if (state.native && native) {
    const action = state.paused ? native.resume(state.gameId) : native.pause(state.gameId);
    void action.then(applyNative).catch((error) => {
      state = { ...state, error: error instanceof Error ? error.message : "Não consegui pausar/continuar." };
      emit();
    });
    return;
  }
  if (!state.active) return;
  state = { ...state, paused: !state.paused };
  emit();
}

export function cancelDownload() {
  if (!state.active && !state.paused) return;
  const native = bridge();
  if (state.native && native) {
    void native.cancel(state.gameId).then(applyNative).catch(() => {});
  }
  state = idleState();
  emit();
  stopTimer();
}

export function getDownloadError(): string { return state.error; }
