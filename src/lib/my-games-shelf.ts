import { displayConsoleName, shortConsoleName } from "@/lib/home";

/** Prateleiras de "Meus jogos": lógica pura das caixas em pé. */

/** Caixa do jogo na prateleira, em px (capa de frente, como na imagem). */
export const GAME_BOX_WIDTH = 228;
export const GAME_BOX_HEIGHT = 326;
/** Respiro entre caixas e recuo lateral dentro da prateleira. */
export const GAME_BOX_GAP = 46;
export const SHELF_INSET = 8;

/** Quantas caixas cabem numa prateleira com esta largura útil. */
export function boxesPerShelf(containerWidth: number): number {
  if (!Number.isFinite(containerWidth) || containerWidth <= 0) return 1;
  const usable = containerWidth - SHELF_INSET * 2;
  return Math.max(1, Math.floor((usable + GAME_BOX_GAP) / (GAME_BOX_WIDTH + GAME_BOX_GAP)));
}

/** Quebra a lista em prateleiras, na ordem em que os jogos já estão. */
export function chunkShelfRows<T>(items: T[], perShelf: number): T[][] {
  const size = Math.max(1, Math.floor(perShelf) || 1);
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += size) rows.push(items.slice(i, i + size));
  return rows;
}

const FULL_CONSOLE_NAMES: Record<string, string> = {
  ps1: "PlayStation",
  playstation: "PlayStation",
  ps2: "PlayStation 2",
  ps3: "PlayStation 3",
  ps4: "PlayStation 4",
  ps5: "PlayStation 5",
  psp: "PlayStation Portable",
  switch: "Nintendo Switch",
  "switch 2": "Nintendo Switch 2",
  "3ds": "Nintendo 3DS",
  ds: "Nintendo DS",
  nes: "Nintendo Entertainment System",
  "super nintendo": "Super Nintendo",
  "nintendo 64": "Nintendo 64",
  gamecube: "Nintendo GameCube",
  wii: "Nintendo Wii",
  "wii u": "Nintendo Wii U",
  "game boy": "Game Boy",
  "game boy color": "Game Boy Color",
  "game boy advance": "Game Boy Advance",
  "xbox series": "Xbox Series X|S",
};

/** Nome completo do console pro título da prateleira ("PlayStation 2"). */
export function fullConsoleName(consoleName: string): string {
  const short = shortConsoleName(consoleName);
  return FULL_CONSOLE_NAMES[short.trim().toLowerCase()] ?? displayConsoleName(consoleName);
}

export type ConsoleShelf<T> = {
  /** Nome curto do console ("PS2"), chave da prateleira e da cor. */
  label: string;
  /** Nome completo ("PlayStation 2"), o título da prateleira. */
  name: string;
  games: T[];
  /** Última vez que algum jogo deste console foi jogado (ISO). */
  lastPlayedAt: string;
};

/**
 * Uma prateleira por console: primeiro o console jogado mais
 * recentemente. "PlayStation 2" e "PS2" caem na mesma prateleira.
 * Dentro dela, os jogos ficam na ordem em que já estavam.
 */
export function groupGamesByConsole<
  T extends { console: string; lastPlayedAt?: string; installedAt?: string },
>(games: T[]): ConsoleShelf<T>[] {
  const shelves = new Map<string, ConsoleShelf<T>>();
  // Recência comparada como data, não como texto: ISO com fuso
  // ("...T10:00-03:00") ordena errado em comparação de string, e um
  // jogo recém-instalado (sem lastPlayedAt) conta pela instalação.
  const recency = (iso: string) => {
    const time = Date.parse(iso);
    return Number.isFinite(time) ? time : -Infinity;
  };
  for (const game of games) {
    const label = shortConsoleName(game.console);
    const key = label.toLowerCase();
    const shelf = shelves.get(key) ?? {
      label,
      name: fullConsoleName(game.console),
      games: [],
      lastPlayedAt: "",
    };
    shelf.games.push(game);
    const gameRecency = game.lastPlayedAt ?? game.installedAt ?? "";
    if (recency(gameRecency) > recency(shelf.lastPlayedAt)) {
      shelf.lastPlayedAt = gameRecency;
    }
    shelves.set(key, shelf);
  }
  return [...shelves.values()].sort((a, b) => {
    const byRecency = recency(b.lastPlayedAt) - recency(a.lastPlayedAt);
    // Sem data nos dois lados a diferença é NaN: cai pro nome.
    return byRecency !== 0 && !Number.isNaN(byRecency)
      ? byRecency
      : a.label.localeCompare(b.label);
  });
}

/**
 * Cor do console (nome curto, minúsculo), as mesmas da grade de
 * Consoles: bolinha do título e degradê da lombada fina da caixa.
 * Fica aqui, e não importando data.ts, pra esta tela não carregar
 * os catálogos junto.
 */
const CONSOLE_COLORS: Record<string, string> = {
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

export function consoleColor(label: string): string {
  return CONSOLE_COLORS[label.trim().toLowerCase()] ?? "#8b5cf6";
}
