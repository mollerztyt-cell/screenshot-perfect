// Lógica pura do Big Picture (testável sem renderizar a tela).

export const BP_SECTIONS = ["inicio", "biblioteca", "consoles", "downloads"] as const;
export type BpSection = (typeof BP_SECTIONS)[number];

export const BP_SECTION_LABELS: Record<BpSection, string> = {
  inicio: "Início",
  biblioteca: "Biblioteca",
  consoles: "Consoles",
  downloads: "Downloads",
};

/** LB/RB (ou Q/E) gira pelas seções, com volta nas pontas. */
export function cycleSection(current: BpSection, delta: 1 | -1): BpSection {
  const index = BP_SECTIONS.indexOf(current);
  const next = (index + delta + BP_SECTIONS.length) % BP_SECTIONS.length;
  return BP_SECTIONS[next] ?? current;
}

export type BpRect = { x: number; y: number; width: number; height: number };
export type BpDirection = "up" | "down" | "left" | "right";

/**
 * Navegação espacial: a partir do item focado, acha o vizinho mais próximo
 * na direção pedida (centro a centro, penalizando desvio perpendicular).
 * Devolve o índice atual quando não há vizinho naquela direção.
 */
export function spatialNext(rects: BpRect[], current: number, direction: BpDirection): number {
  const from = rects[current];
  if (!from) return current;
  const cx = from.x + from.width / 2;
  const cy = from.y + from.height / 2;
  let best = current;
  let bestScore = Infinity;
  rects.forEach((rect, index) => {
    if (index === current) return;
    const dx = rect.x + rect.width / 2 - cx;
    const dy = rect.y + rect.height / 2 - cy;
    const primary =
      direction === "left" ? -dx : direction === "right" ? dx : direction === "up" ? -dy : dy;
    if (primary <= 8) return;
    const perpendicular =
      direction === "left" || direction === "right" ? Math.abs(dy) : Math.abs(dx);
    const score = primary + perpendicular * 2;
    if (score < bestScore) {
      bestScore = score;
      best = index;
    }
  });
  return best;
}

/** Teclado na tela da busca, igual ao modelo de console. */
export const BP_KEYBOARD_ROWS: string[][] = [
  ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
  ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
  ["A", "S", "D", "F", "G", "H", "J", "K", "L", ":"],
  ["Z", "X", "C", "V", "B", "N", "M", "-", "'", "&"],
];

export function normalizeSearch(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

export type BpSearchGame = { title: string; cover: string; console: string };

/**
 * Filtra jogos pelo nome (sem acento/caixa), sem repetir título+console.
 * Com `consoleTitle`, a busca fica só naquele console (busca aberta de
 * dentro da área dele); sem ele, olha todos.
 */
export function filterSearchGames<T extends BpSearchGame>(
  games: T[],
  query: string,
  limit = 120,
  consoleTitle?: string | null,
): T[] {
  const needle = normalizeSearch(query);
  if (needle.length < 2) return [];
  const scope = consoleTitle ? normalizeSearch(consoleTitle) : null;
  const seen = new Set<string>();
  const results: T[] = [];
  for (const game of games) {
    if (scope && normalizeSearch(game.console) !== scope) continue;
    if (!normalizeSearch(game.title).includes(needle)) continue;
    const key = `${normalizeSearch(game.title)}|${game.console}`;
    if (seen.has(key)) continue;
    seen.add(key);
    results.push(game);
    if (results.length >= limit) break;
  }
  return results;
}

export type BpPadAction =
  | "up"
  | "down"
  | "left"
  | "right"
  | "select"
  | "back"
  | "favorite"
  | "search"
  | "prevSection"
  | "nextSection"
  | "menu";

/** Botões padrão (standard mapping) do controle. */
export const BP_PAD_BUTTONS: Record<number, BpPadAction> = {
  0: "select", // A / ✕
  1: "back", // B / ○
  2: "favorite", // X / □
  3: "search", // Y / △
  4: "prevSection", // LB / L1
  5: "nextSection", // RB / R1
  9: "menu", // Start / Options
  12: "up",
  13: "down",
  14: "left",
  15: "right",
};

/**
 * Arte larga do Início (fundo atrás da fileira "No seu PC"), por jogo
 * instalado. Sem arte própria, o fundo usa a capa vertical.
 */
export const BP_HOME_ART: Record<string, string> = {
  "resident-evil-4-ps2":
    "https://the-last-escape.biohazardfrance.net/soluces/img_bio4/og_image/image_bio4.jpg",
  "example-the-warriors-ps2": "https://assets.fanart.tv/fanart/the-warriors-5e6a4c984eaea.jpg",
};

export function homeArtFor(game: { id?: string; cover: string }): string {
  return (game.id ? BP_HOME_ART[game.id] : undefined) ?? game.cover;
}

/** Minutos jogados dos exemplos do Início, como no modelo de console. */
export const BP_HOME_PLAYED_MINUTES: Record<string, number> = {
  "resident-evil-4-ps2": 6,
  "example-the-warriors-ps2": 3,
};

/**
 * A fileira do Início desliza pra esquerda: o jogo focado fica sempre na
 * primeira posição e os anteriores saem pela borda.
 */
export function homeRowOffset(focusIndex: number, cardWidth: number, gap: number): number {
  return 0 - Math.max(0, focusIndex) * (cardWidth + gap);
}

/** Analógico esquerdo vira direção quando passa do limiar. */
export function axisDirection(x: number, y: number): BpDirection | null {
  const threshold = 0.55;
  if (Math.abs(x) < threshold && Math.abs(y) < threshold) return null;
  if (Math.abs(x) >= Math.abs(y)) return x > 0 ? "right" : "left";
  return y > 0 ? "down" : "up";
}

/**
 * Ordem de pré-carregamento das capas: a focada primeiro, depois os
 * vizinhos alternando direita/esquerda (pra onde o foco anda), sem
 * repetir URL. É o que faz a grade parecer instantânea estilo console.
 */
export function preloadWindowUrls(urls: string[], focusIndex: number, radius = 24): string[] {
  if (urls.length === 0) return [];
  const focus = Math.min(Math.max(0, focusIndex), urls.length - 1);
  const seen = new Set<string>();
  const ordered: string[] = [];
  const push = (index: number) => {
    const url = urls[index];
    if (!url || seen.has(url)) return;
    seen.add(url);
    ordered.push(url);
  };
  push(focus);
  for (let step = 1; step <= radius; step += 1) {
    push(focus + step);
    push(focus - step);
  }
  return ordered;
}
