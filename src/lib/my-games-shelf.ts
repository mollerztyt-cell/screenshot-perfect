/** Estante de "Meus jogos" (nostalgia, item 4): lógica pura da prateleira. */

export type MyGamesView = "capas" | "estante";

export const MY_GAMES_VIEW_STORAGE_KEY = "vyron.my-games-view";

export function parseMyGamesView(raw: string | null): MyGamesView {
  return raw === "estante" ? "estante" : "capas";
}

/** Largura da lombada e respiro entre caixas, em px. */
export const SPINE_WIDTH = 56;
export const SPINE_GAP = 10;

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
