import { shortConsoleName } from "@/lib/home";

/** Estante de "Meus jogos" (nostalgia, item 4): lógica pura da prateleira. */

export type MyGamesView = "capas" | "estante";

export const MY_GAMES_VIEW_STORAGE_KEY = "vyron.my-games-view";

/** Estante é o padrão de quem ainda não escolheu; a escolha salva manda. */
export function parseMyGamesView(raw: string | null): MyGamesView {
  return raw === "capas" ? "capas" : "estante";
}

/** Largura da lombada e respiro entre caixas, em px. */
export const SPINE_WIDTH = 56;
export const SPINE_GAP = 10;
/** Respiro lateral dentro da tábua (px-2 dos dois lados). */
export const SHELF_PADDING = 16;
/** Prateleira nunca fica mais estreita que isto, mesmo com 1 jogo. */
export const SHELF_MIN_WIDTH = 320;

/** Quantas lombadas cabem numa prateleira com esta largura útil. */
export function spinesPerShelf(containerWidth: number): number {
  if (!Number.isFinite(containerWidth) || containerWidth <= 0) return 1;
  return Math.max(1, Math.floor((containerWidth + SPINE_GAP) / (SPINE_WIDTH + SPINE_GAP)));
}

/** Quebra a lista em prateleiras, na ordem em que os jogos já estão. */
export function chunkShelfRows<T>(items: T[], perShelf: number): T[][] {
  const size = Math.max(1, Math.floor(perShelf) || 1);
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += size) rows.push(items.slice(i, i + size));
  return rows;
}

/**
 * Largura da tábua: só o espaço dos jogos dela (lombadas + respiros),
 * com mínimo de 320px. Assim várias prateleiras cabem lado a lado.
 */
export function shelfBoardWidth(count: number): number {
  const n = Math.max(0, Math.floor(count) || 0);
  if (n === 0) return SHELF_MIN_WIDTH;
  return Math.max(
    SHELF_MIN_WIDTH,
    n * SPINE_WIDTH + (n - 1) * SPINE_GAP + SHELF_PADDING,
  );
}

export type ConsoleShelf<T> = {
  /** Nome curto do console ("PS2"), o mesmo da faixa da lombada. */
  label: string;
  games: T[];
  /** Última vez que algum jogo deste console foi jogado (ISO). */
  lastPlayedAt: string;
};

/**
 * Uma prateleira por console: primeiro o console jogado mais
 * recentemente. "PlayStation 2" e "PS2" caem na mesma prateleira.
 * Dentro dela, os jogos ficam na ordem em que já estavam.
 */
export function groupGamesByConsole<T extends { console: string; lastPlayedAt?: string }>(
  games: T[],
): ConsoleShelf<T>[] {
  const shelves = new Map<string, ConsoleShelf<T>>();
  for (const game of games) {
    const label = shortConsoleName(game.console);
    const key = label.toLowerCase();
    const shelf = shelves.get(key) ?? { label, games: [], lastPlayedAt: "" };
    shelf.games.push(game);
    if ((game.lastPlayedAt ?? "") > shelf.lastPlayedAt) {
      shelf.lastPlayedAt = game.lastPlayedAt ?? "";
    }
    shelves.set(key, shelf);
  }
  return [...shelves.values()].sort(
    (a, b) =>
      b.lastPlayedAt.localeCompare(a.lastPlayedAt) || a.label.localeCompare(b.label),
  );
}

/**
 * Cor da faixa da lombada por console (nome curto, minúsculo), as
 * mesmas cores da grade de Consoles. Fica aqui, e não importando
 * data.ts, pra esta tela não carregar os catálogos junto.
 */
const CONSOLE_BAND_COLORS: Record<string, string> = {
  "switch 2": "#e60012",
  switch: "#e60012",
  ps5: "#ffffff",
  ps4: "#ffffff",
  ps3: "#ffffff",
  ps2: "#2f6fe0",
  ps1: "#ffffff",
  playstation: "#ffffff",
  psp: "#d4d4d4",
  "xbox series": "#3dbb3d",
  "xbox one": "#3dbb3d",
  "xbox 360": "#7cc142",
  xbox: "#7cc142",
  "wii u": "#a1a1aa",
  wii: "#a1a1aa",
  "super nintendo": "#e4002b",
  nes: "#e4002b",
  gamecube: "#c7c7d1",
  "nintendo 64": "#2c8ad4",
  dreamcast: "#ff5a1f",
  "sega saturn": "#7aa3ff",
  "3ds": "#e60012",
  ds: "#ffffff",
  "nintendo ds": "#ffffff",
  "game boy advance": "#3b5bff",
  "game boy": "#3b82f6",
  "game boy color": "#ff3ea5",
  "mega drive": "#ffffff",
  "master system": "#e30613",
  "game gear": "#ffffff",
  "atari 2600": "#e30613",
  mame: "#2f6fe0",
};

export function consoleBandColor(label: string): string {
  return CONSOLE_BAND_COLORS[label.trim().toLowerCase()] ?? "#8b5cf6";
}

/** Texto legível sobre a faixa colorida da lombada (preto nas claras). */
export function spineBandTextColor(hex: string): "#111111" | "#ffffff" {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return "#ffffff";
  const value = parseInt(match[1], 16);
  const r = (value >> 16) & 0xff;
  const g = (value >> 8) & 0xff;
  const b = value & 0xff;
  // Luminância percebida (Rec. 601).
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? "#111111" : "#ffffff";
}
