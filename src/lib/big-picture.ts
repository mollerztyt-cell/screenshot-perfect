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
 * Navegação espacial: a partir do item focado, acha o vizinho na direção
 * pedida mantendo a coluna (cima/baixo) ou a linha (esquerda/direita).
 * Candidato alinhado na mesma coluna/linha sempre ganha de um diagonal
 * mais perto — sem isso, andar pra direita e depois pra baixo puxava o
 * foco de volta pra esquerda. Sem alinhado (ex.: última fileira
 * incompleta), cai pro vizinho mais próximo, penalizando o desvio
 * perpendicular. Devolve o índice atual quando não há vizinho.
 */
export function spatialNext(rects: BpRect[], current: number, direction: BpDirection): number {
  if (rects.length === 0) return 0;
  // Índice velho (lista encolheu: botão desabilitou/sumiu) não pode
  // travar a navegação fora da lista.
  const clamped = Number.isFinite(current)
    ? Math.min(Math.max(0, Math.trunc(current)), rects.length - 1)
    : 0;
  const from = rects[clamped];
  if (!from) return clamped;
  current = clamped;
  const cx = from.x + from.width / 2;
  const cy = from.y + from.height / 2;
  const vertical = direction === "up" || direction === "down";
  // Mesma coluna/linha: centro dentro de metade do item focado.
  const alignTolerance = Math.max(12, (vertical ? from.width : from.height) / 2);
  let bestAligned = current;
  let bestAlignedScore = Infinity;
  let best = current;
  let bestScore = Infinity;
  rects.forEach((rect, index) => {
    if (index === current) return;
    const dx = rect.x + rect.width / 2 - cx;
    const dy = rect.y + rect.height / 2 - cy;
    const primary =
      direction === "left" ? -dx : direction === "right" ? dx : direction === "up" ? -dy : dy;
    if (primary <= 8) return;
    const perpendicular = vertical ? Math.abs(dx) : Math.abs(dy);
    if (perpendicular <= alignTolerance) {
      const score = primary + perpendicular;
      if (score < bestAlignedScore) {
        bestAlignedScore = score;
        bestAligned = index;
      }
    }
    const score = primary + perpendicular * 2;
    if (score < bestScore) {
      bestScore = score;
      best = index;
    }
  });
  return bestAligned !== current ? bestAligned : best;
}

/**
 * Rolagem vertical pra revelar o item focado, sem mexer na horizontal
 * (o `scrollIntoView` com `inline: "nearest"` puxava a grade de lado).
 * `itemTop` é relativo ao topo da área visível do contêiner; devolve o
 * `scrollTop` destino — o atual quando o item já está visível com
 * respiro. Como o destino é absoluto, repetir o comando no meio da
 * animação suave só retargeta, sem pulo de volta.
 */
export function bpRevealScrollTop({
  scrollTop,
  viewportHeight,
  itemTop,
  itemHeight,
  margin = 24,
}: {
  scrollTop: number;
  viewportHeight: number;
  itemTop: number;
  itemHeight: number;
  margin?: number;
}): number {
  let target = scrollTop;
  if (itemTop < margin) {
    target = scrollTop + itemTop - margin;
  } else if (itemTop + itemHeight > viewportHeight - margin) {
    target = scrollTop + itemTop + itemHeight - (viewportHeight - margin);
    // Item mais alto que a área visível: alinha pelo topo, não pela base.
    if (itemHeight > viewportHeight - margin * 2) target = scrollTop + itemTop - margin;
  }
  return Math.max(0, target);
}

export type BpPointerSpot = { x: number; y: number };

/**
 * O mouse está parado no mesmo lugar de quando o controle/teclado
 * andou? Nesse caso o `mouseenter` veio da grade rolando por baixo do
 * cursor, não de movimento do usuário — e não pode roubar o foco
 * (era o "puxa pra esquerda" ao descer na grade).
 */
export function isParkedPointer(
  parked: BpPointerSpot | null,
  point: BpPointerSpot,
  tolerance = 4,
): boolean {
  if (!parked) return false;
  return Math.abs(point.x - parked.x) <= tolerance && Math.abs(point.y - parked.y) <= tolerance;
}

/** Teclado na tela da busca, igual ao modelo de console. */
export const BP_KEYBOARD_ROWS: string[][] = [
  ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
  ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
  ["A", "S", "D", "F", "G", "H", "J", "K", "L", ":"],
  ["Z", "X", "C", "V", "B", "N", "M", "-", "'", "&"],
];

export function normalizeSearch(text: string): string {
  return (
    text
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      // Apóstrofo some ("Assassin's" = "assassins"); o resto da
      // pontuação vira espaço ("Spider-Man" = "spider man",
      // "Shrek 2: The Game" = "shrek 2 the game") e espaço repetido
      // (tecla Espaço/Y apertada duas vezes) não quebra a busca.
      .replace(/['’]/g, "")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim()
  );
}

export type BpSearchGame = { title: string; cover: string; console: string; wideArt?: string | undefined };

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
  if (needle.length < 2 || limit <= 0) return [];
  const scope = consoleTitle ? normalizeSearch(consoleTitle) : null;
  const seen = new Set<string>();
  const matches: { game: T; rank: number }[] = [];
  for (const game of games) {
    if (scope && normalizeSearch(game.console) !== scope) continue;
    const title = normalizeSearch(game.title);
    const at = title.indexOf(needle);
    if (at < 0) continue;
    const key = `${title}|${normalizeSearch(game.console)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    // Título exato e começo de título/palavra vêm antes de substring
    // no meio: sem isso o limite cortava o jogo procurado (que está
    // num console mais pro fim da lista) atrás de dezenas de
    // títulos que só contêm o termo. Empate mantém a ordem de
    // entrada (sort estável), ou seja, a ordem do catálogo.
    const rank = title === needle ? 0 : at === 0 ? 1 : title[at - 1] === " " ? 2 : 3;
    matches.push({ game, rank });
  }
  matches.sort((a, b) => a.rank - b.rank);
  return matches.slice(0, limit).map((match) => match.game);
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
  8: "back", // View / Share / Create
  9: "menu", // Start / Options
  12: "up",
  13: "down",
  14: "left",
  15: "right",
  16: "menu", // Home / PS / Xbox
};

/**
 * Nem todo navegador entrega Xbox/PS4/PS5 no "standard mapping": no
 * Firefox/Safari e em vários controles genéricos/Bluetooth os índices
 * mudam (no PlayStation o ✕ vira o botão 1, o direcional vira eixo…).
 * Sem traduzir isso, o controle "não pega" pra quem não usa Chrome.
 */
const BP_PAD_BUTTONS_PLAYSTATION: Record<number, BpPadAction> = {
  0: "favorite", // □
  1: "select", // ✕
  2: "back", // ○
  3: "search", // △
  4: "prevSection", // L1
  5: "nextSection", // R1
  8: "back", // Share / Create
  9: "menu", // Options
  12: "menu", // PS
  14: "up",
  15: "right",
  16: "down",
  17: "left",
};

const BP_PAD_BUTTONS_XBOX: Record<number, BpPadAction> = {
  0: "select", // A
  1: "back", // B
  2: "favorite", // X
  3: "search", // Y
  4: "prevSection", // LB
  5: "nextSection", // RB
  6: "back", // View
  7: "menu", // Menu
  10: "up",
  11: "right",
  12: "down",
  13: "left",
};

export type BpPadSnapshot = {
  id?: string;
  mapping?: string;
  buttons: readonly { pressed: boolean; value: number }[];
  axes: readonly number[];
};

function bpPadButtonMap(pad: BpPadSnapshot): Record<number, BpPadAction> {
  if (pad.mapping === "standard") return BP_PAD_BUTTONS;
  const id = (pad.id ?? "").toLowerCase();
  if (
    id.includes("054c") ||
    id.includes("dualsense") ||
    id.includes("dualshock") ||
    id.includes("playstation") ||
    id.includes("wireless controller")
  ) {
    return BP_PAD_BUTTONS_PLAYSTATION;
  }
  if (id.includes("045e") || id.includes("xbox") || id.includes("xinput")) {
    return BP_PAD_BUTTONS_XBOX;
  }
  return BP_PAD_BUTTONS;
}

/** Direcional em eixo (hat switch) de controle genérico: valores discretos. */
export function hatDirection(value: number): BpDirection | null {
  const steps: [number, BpDirection][] = [
    [-1, "up"],
    [-0.714, "up"],
    [-0.429, "right"],
    [-0.143, "right"],
    [0.143, "down"],
    [0.429, "down"],
    [0.714, "left"],
    [1, "left"],
  ];
  for (const [step, direction] of steps) {
    if (Math.abs(value - step) < 0.05) return direction;
  }
  return null;
}

export type BpPadState = {
  /** Ações seguradas neste instante (sem direção: ela vai em `direction`). */
  actions: Set<BpPadAction>;
  direction: BpDirection | null;
};

/**
 * Lê um controle qualquer (Xbox/PS4/PS5/genérico, standard ou não) e
 * devolve ações + direção. Botão conta pelo valor também: gatilho e
 * botão analógico de alguns controles não marcam `pressed`.
 */
export function bpPadState(pad: BpPadSnapshot): BpPadState {
  const map = bpPadButtonMap(pad);
  const actions = new Set<BpPadAction>();
  let direction: BpDirection | null = null;
  pad.buttons.forEach((button, index) => {
    // `!(value >= 0.5)` e não `value < 0.5`: valor NaN (controle
    // genérico bugado) contava como apertado pra sempre.
    if (!button.pressed && !(button.value >= 0.5)) return;
    const action = map[index];
    if (!action) return;
    if (action === "up" || action === "down" || action === "left" || action === "right") {
      direction ??= action;
    } else {
      actions.add(action);
    }
  });
  if (!direction) {
    const axes = pad.axes;
    // Analógico esquerdo, depois o direito (no PlayStation sem standard
    // o direito fica nos eixos 2 e 5, com os gatilhos em 3 e 4).
    const playstation = map === BP_PAD_BUTTONS_PLAYSTATION;
    direction =
      axisDirection(axes[0] ?? 0, axes[1] ?? 0) ??
      axisDirection(axes[2] ?? 0, axes[playstation ? 5 : 3] ?? 0);
  }
  if (!direction && pad.mapping !== "standard" && map === BP_PAD_BUTTONS) {
    // Direcional como eixo em controle genérico (eixos 6/7) ou hat (9).
    // Só no controle desconhecido: PlayStation/Xbox já têm o
    // direcional mapeado em botão, e neles eixo 6/7 pode ser gatilho
    // descansando em -1 — isso virava "esquerda" fantasma sem parar.
    direction =
      axisDirection(pad.axes[6] ?? 0, pad.axes[7] ?? 0) ??
      (pad.axes.length >= 10 ? hatDirection(pad.axes[9] ?? 1.286) : null);
  }
  return { actions, direction };
}

/**
 * Arte larga do Início (fundo atrás da fileira "No seu PC"), por jogo
 * instalado. Sem arte própria, o fundo usa a capa vertical.
 */
export const BP_HOME_ART: Record<string, string> = {
  "resident-evil-4-ps2":
    "https://the-last-escape.biohazardfrance.net/soluces/img_bio4/og_image/image_bio4.jpg",
  "example-the-warriors-ps2": "https://assets.fanart.tv/fanart/the-warriors-5e6a4c984eaea.jpg",
  // background_image do RAWG (arte larga original, sem resize).
  "god-of-war-ii-ps2": "https://media.rawg.io/media/games/615/615e9fc0a325e0d87b84dad029b8b7b9.jpg",
};

/** Arte larga por título normalizado: vale no catálogo e no instalado. */
const BP_WIDE_ART_BY_TITLE: Record<string, string> = {
  "god of war ii": BP_HOME_ART["god-of-war-ii-ps2"]!,
};

export type BpArtGame = {
  id?: string | undefined;
  title?: string | undefined;
  cover: string;
  /** Arte larga (background_image) vinda do catálogo/instalado. */
  wideArt?: string | undefined;
};

/**
 * Arte larga de alta resolução quando existe (catálogo/RAWG); capa
 * vertical só como último recurso, nunca esticada no cenário.
 */
export function wideArtFor(game: BpArtGame): string | undefined {
  if (game.wideArt) return game.wideArt;
  if (game.id && BP_HOME_ART[game.id]) return BP_HOME_ART[game.id];
  if (game.title) return BP_WIDE_ART_BY_TITLE[normalizeSearch(game.title)];
  return undefined;
}

export function homeArtFor(game: BpArtGame): string {
  return wideArtFor(game) ?? game.cover;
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
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  const threshold = 0.45;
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
  const focus = Number.isFinite(focusIndex)
    ? Math.min(Math.max(0, Math.trunc(focusIndex)), urls.length - 1)
    : 0;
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
