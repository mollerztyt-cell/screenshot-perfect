import type { PadKind, PadState } from "./use-gamepads";

/**
 * Onde fica cada botão em cada foto, e qual botão do controle da pessoa
 * vale por ele. Medidas em pixels da própria foto (largura x altura).
 */

/** Centro x/y, raio x/y e giro em graus. */
export type Spot = readonly [x: number, y: number, rx: number, ry: number, turn?: number];
/** Botão do controle ligado (índice do padrão Gamepad) ou direção de um analógico. */
export type PadInput = number | { axis: number; sign: 1 | -1 };

export type StickSpot = {
  /** A parte de cima, que a mão empurra. */
  cap: Spot;
  /** Cor do que aparece embaixo quando ela sai do lugar. */
  under: string;
};

export type PadLayout = {
  photo: string;
  width: number;
  height: number;
  spots: Readonly<Record<string, Spot>>;
  /** Botões de ombro: ficam na quina, então a luz sai por trás da foto. */
  rims?: Readonly<Record<string, Spot>>;
  left?: StickSpot;
  right?: StickSpot;
  credit?: string;
};

export type OwnPad = "xone" | "ds4" | "ds5" | "swpro";

const DARK = "#0b0b0e";

/** O controle da pessoa: a chave de cada ponto é o índice do botão. */
export const OWN_LAYOUTS: Record<OwnPad, PadLayout> = {
  xone: {
    photo: "xone",
    width: 940,
    height: 863,
    spots: {
      0: [663, 207, 34, 33],
      1: [688, 137, 32, 32],
      2: [581, 166, 34, 33],
      3: [608, 91, 33, 32],
      8: [361, 235, 24, 23],
      9: [483, 197, 23, 23],
      12: [357, 352, 27, 26],
      13: [397, 443, 27, 26],
      14: [327, 415, 27, 25],
      15: [430, 375, 27, 25],
      16: [373, 118, 40, 36],
    },
    rims: {
      4: [132, 128, 96, 17, -37],
      5: [537, 13, 78, 15, 2],
      6: [18, 250, 16, 40, 14],
      7: [612, 2, 62, 13, 14],
    },
    left: { cap: [225, 257, 54, 50], under: DARK },
    right: { cap: [615, 285, 52, 50], under: DARK },
  },
  ds4: {
    photo: "ds4",
    width: 960,
    height: 837,
    spots: {
      0: [781, 371, 34, 32],
      1: [877, 343, 34, 32],
      2: [753, 293, 34, 32],
      3: [849, 263, 34, 32],
      8: [432, 78, 17, 24, 28],
      9: [771, 213, 17, 24, 28],
      12: [325, 68, 31, 28],
      13: [272, 147, 31, 28],
      14: [257, 89, 33, 26],
      15: [341, 127, 33, 26],
      16: [490, 331, 26, 26],
    },
    rims: {
      4: [377, 16, 66, 14, 12],
      5: [908, 222, 58, 16, 38],
      6: [360, -2, 56, 12, 4],
      7: [932, 206, 50, 12, 48],
    },
    left: { cap: [351, 235, 55, 48], under: DARK },
    right: { cap: [617, 350, 56, 50], under: DARK },
  },
  ds5: {
    photo: "ds5",
    width: 960,
    height: 793,
    spots: {
      0: [831, 323, 31, 28],
      1: [914, 302, 30, 28],
      2: [787, 249, 31, 27],
      3: [869, 230, 31, 27],
      8: [423, 45, 14, 20, 4],
      9: [811, 187, 15, 18, 32],
      12: [342, 50, 30, 26],
      13: [301, 110, 28, 26],
      14: [279, 63, 32, 24],
      15: [364, 95, 32, 24],
      16: [535, 270, 32, 22, 10],
    },
    rims: {
      4: [345, 5, 78, 12, 4],
      5: [887, 189, 72, 12, 34],
      6: [330, -8, 60, 11, 0],
      7: [905, 172, 58, 11, 40],
    },
    left: { cap: [401, 179, 51, 44], under: DARK },
    right: { cap: [693, 283, 52, 45], under: DARK },
    credit: "Foto: Alex Cochrane, CC BY-SA 4.0 (fundo removido)",
  },
  swpro: {
    photo: "swpro",
    width: 940,
    height: 760,
    spots: {
      0: [757, 259, 35, 32],
      1: [845, 223, 35, 32],
      2: [700, 192, 35, 32],
      3: [787, 157, 35, 32],
      8: [441, 85, 22, 20],
      9: [661, 130, 22, 20],
      12: [367, 200, 26, 25],
      13: [341, 280, 26, 25],
      14: [313, 230, 27, 24],
      15: [400, 245, 27, 24],
      16: [595, 178, 27, 24],
    },
    rims: {
      4: [355, 9, 92, 12, 3],
      5: [826, 104, 100, 12, 27],
      6: [335, -6, 70, 11, 0],
      7: [850, 88, 80, 11, 30],
    },
    left: { cap: [279, 93, 54, 46], under: DARK },
    right: { cap: [614, 273, 56, 47], under: DARK },
  },
};

type Tone = { bg: string; fg?: string };

/** Uma linha do "qual é qual": o botão do console e o que vale por ele. */
export type ConsoleControl = {
  id: string;
  /** O que está escrito no botão. */
  label: string;
  /** Nome falado, quando o escrito não basta. */
  name?: string;
  input: readonly PadInput[];
  tone?: Tone;
};

export type ConsolePad = {
  id: string;
  name: string;
  year: number;
  /** Uma lembrança sobre o controle. */
  memory: string;
  glow: string;
  controls: readonly ConsoleControl[];
  layout: PadLayout;
  /** O direcional também anda com o analógico (console sem analógico). */
  stickAsDpad?: boolean;
};

const axis = (index: number, sign: 1 | -1): PadInput => ({ axis: index, sign });

const PS = {
  cross: { bg: "#26262c", fg: "#8fb8ff" },
  circle: { bg: "#26262c", fg: "#ff7b7f" },
  square: { bg: "#26262c", fg: "#f0a0dc" },
  triangle: { bg: "#26262c", fg: "#4fd8bd" },
} satisfies Record<string, Tone>;

const PS_CONTROLS: readonly ConsoleControl[] = [
  { id: "0", label: "✕", name: "Xis", input: [0], tone: PS.cross },
  { id: "1", label: "○", name: "Bolinha", input: [1], tone: PS.circle },
  { id: "2", label: "□", name: "Quadrado", input: [2], tone: PS.square },
  { id: "3", label: "△", name: "Triângulo", input: [3], tone: PS.triangle },
  { id: "4", label: "L1", input: [4] },
  { id: "5", label: "R1", input: [5] },
  { id: "6", label: "L2", input: [6] },
  { id: "7", label: "R2", input: [7] },
  { id: "8", label: "Select", input: [8] },
  { id: "9", label: "Start", input: [9] },
  { id: "l3", label: "L3", input: [10] },
  { id: "r3", label: "R3", input: [11] },
];

export const CONSOLE_PADS: readonly ConsolePad[] = [
  {
    id: "snes",
    name: "Super Nintendo",
    year: 1990,
    memory: "Foi ele que trouxe os botões de ombro.",
    glow: "150 130 235",
    stickAsDpad: true,
    controls: [
      { id: "b", label: "B", input: [0], tone: { bg: "#6c50b8" } },
      { id: "a", label: "A", input: [1], tone: { bg: "#6c50b8" } },
      { id: "y", label: "Y", input: [2], tone: { bg: "#c3bfee", fg: "#25204a" } },
      { id: "x", label: "X", input: [3], tone: { bg: "#c3bfee", fg: "#25204a" } },
      { id: "l", label: "L", input: [4] },
      { id: "r", label: "R", input: [5] },
      { id: "select", label: "Select", input: [8] },
      { id: "start", label: "Start", input: [9] },
    ],
    layout: {
      photo: "snes",
      width: 1000,
      height: 612,
      spots: {
        b: [741, 435, 40, 39],
        a: [858, 387, 40, 39],
        y: [669, 341, 40, 39],
        x: [786, 293, 40, 39],
        select: [384, 305, 43, 20, -23],
        start: [489, 331, 43, 20, -23],
        up: [220, 173, 28, 28, 14],
        down: [190, 276, 28, 28, 14],
        left: [153, 216, 28, 28, 14],
        right: [259, 235, 28, 28, 14],
      },
      rims: { l: [215, 40, 110, 14, 3], r: [868, 192, 92, 14, 32] },
    },
  },
  {
    id: "md",
    name: "Mega Drive",
    year: 1988,
    memory: "Ganhou seis botões por causa do Street Fighter II.",
    glow: "70 120 255",
    stickAsDpad: true,
    controls: [
      { id: "a", label: "A", input: [2] },
      { id: "b", label: "B", input: [0] },
      { id: "c", label: "C", input: [1] },
      { id: "x", label: "X", input: [4] },
      { id: "y", label: "Y", input: [3] },
      { id: "z", label: "Z", input: [5] },
      { id: "mode", label: "Mode", input: [8] },
      { id: "start", label: "Start", input: [9] },
    ],
    layout: {
      photo: "md",
      width: 1000,
      height: 713,
      spots: {
        a: [621, 412, 42, 39],
        b: [728, 388, 42, 39],
        c: [837, 381, 43, 38],
        x: [638, 310, 35, 32],
        y: [733, 298, 34, 31],
        z: [829, 299, 34, 31],
        start: [496, 281, 38, 18, 9],
        up: [288, 203, 25, 27, 17],
        down: [253, 316, 25, 27, 17],
        left: [212, 242, 27, 25, 17],
        right: [328, 277, 27, 25, 17],
      },
      rims: { mode: [748, 176, 76, 13, 15] },
    },
  },
  {
    id: "ps1",
    name: "PlayStation",
    year: 1994,
    memory: "Com o DualShock vieram os dois analógicos e a vibração.",
    glow: "170 175 200",
    controls: PS_CONTROLS,
    layout: {
      photo: "ps1",
      width: 980,
      height: 782,
      spots: {
        0: [769, 344, 36, 31],
        1: [876, 310, 36, 31],
        2: [727, 271, 36, 30],
        3: [833, 239, 36, 30],
        8: [465, 215, 26, 17, 10],
        9: [620, 254, 28, 16, 12],
        12: [309, 119, 33, 28],
        13: [259, 192, 33, 28],
        14: [237, 141, 34, 26],
        15: [332, 168, 34, 27],
      },
      rims: {
        4: [365, 40, 76, 20, 14],
        5: [882, 172, 78, 18, 14],
        6: [345, 16, 60, 12, 4],
        7: [872, 150, 62, 12, 8],
      },
      left: { cap: [334, 265, 66, 56], under: "#17171a" },
      right: { cap: [598, 329, 67, 54], under: "#17171a" },
    },
  },
  {
    id: "n64",
    name: "Nintendo 64",
    year: 1996,
    memory: "Três pegadas, e o Z escondido atrás.",
    glow: "205 62 76",
    controls: [
      { id: "a", label: "A", input: [0], tone: { bg: "#1457c0" } },
      { id: "b", label: "B", input: [2], tone: { bg: "#16914f" } },
      { id: "z", label: "Z", name: "Z, atrás do controle", input: [6] },
      { id: "start", label: "Start", input: [9], tone: { bg: "#c8202a" } },
      { id: "l", label: "L", input: [4] },
      { id: "r", label: "R", input: [5] },
      { id: "cu", label: "C ↑", input: [axis(3, -1)], tone: { bg: "#f5a80c", fg: "#2b1c00" } },
      { id: "cd", label: "C ↓", input: [axis(3, 1)], tone: { bg: "#f5a80c", fg: "#2b1c00" } },
      { id: "cl", label: "C ←", input: [axis(2, -1)], tone: { bg: "#f5a80c", fg: "#2b1c00" } },
      { id: "cr", label: "C →", input: [axis(2, 1)], tone: { bg: "#f5a80c", fg: "#2b1c00" } },
    ],
    layout: {
      photo: "n64",
      width: 980,
      height: 782,
      spots: {
        a: [720, 325, 39, 32],
        b: [685, 263, 38, 31],
        z: [398, 508, 46, 40],
        start: [523, 233, 35, 26],
        cu: [854, 226, 30, 24],
        cl: [781, 246, 30, 25],
        cr: [887, 282, 30, 26],
        cd: [813, 298, 30, 27],
        up: [303, 137, 28, 24, 12],
        down: [257, 209, 28, 23, 12],
        left: [231, 166, 28, 24, 12],
        right: [326, 176, 28, 23, 12],
      },
      rims: { l: [312, 69, 110, 14, 0], r: [884, 186, 96, 14, 25] },
      left: { cap: [445, 317, 44, 33], under: "#3a3b3e" },
    },
  },
  {
    id: "ps2",
    name: "PlayStation 2",
    year: 2000,
    memory: "Os botões sentiam a força do dedo.",
    glow: "60 95 235",
    controls: PS_CONTROLS,
    layout: {
      photo: "ps2",
      width: 980,
      height: 799,
      spots: {
        0: [768, 356, 36, 31],
        1: [876, 323, 36, 31],
        2: [726, 282, 36, 30],
        3: [833, 250, 36, 30],
        8: [465, 221, 26, 17, 10],
        9: [619, 264, 28, 17, 12],
        12: [311, 122, 32, 28],
        13: [260, 197, 32, 28],
        14: [239, 145, 33, 26],
        15: [334, 174, 33, 27],
      },
      rims: {
        4: [365, 45, 76, 20, 14],
        5: [883, 186, 78, 18, 14],
        6: [345, 20, 60, 12, 4],
        7: [872, 162, 62, 12, 8],
      },
      left: { cap: [337, 269, 67, 56], under: DARK },
      right: { cap: [595, 344, 69, 57], under: DARK },
    },
  },
  {
    id: "gc",
    name: "GameCube",
    year: 2001,
    memory: "O A grandão no meio, pra achar sem olhar.",
    glow: "150 110 240",
    controls: [
      { id: "a", label: "A", input: [0], tone: { bg: "#0f9488" } },
      { id: "b", label: "B", input: [2], tone: { bg: "#d01f2a" } },
      { id: "x", label: "X", input: [1], tone: { bg: "#a9acb9", fg: "#1c1c24" } },
      { id: "y", label: "Y", input: [3], tone: { bg: "#a9acb9", fg: "#1c1c24" } },
      { id: "l", label: "L", input: [6] },
      { id: "r", label: "R", input: [7] },
      { id: "z", label: "Z", input: [5], tone: { bg: "#2546d8" } },
      { id: "start", label: "Start", input: [9] },
    ],
    layout: {
      photo: "gc",
      width: 960,
      height: 831,
      spots: {
        a: [742, 269, 54, 44],
        b: [633, 278, 34, 29],
        x: [835, 288, 31, 46, 18],
        y: [772, 193, 50, 28, 12],
        z: [888, 212, 16, 60, -38],
        start: [532, 221, 22, 20],
        up: [325, 261, 23, 21],
        down: [274, 324, 23, 21],
        left: [263, 271, 23, 21],
        right: [332, 306, 23, 21],
      },
      rims: { l: [330, 13, 110, 13, 2], r: [792, 112, 100, 13, 32] },
      left: { cap: [297, 78, 55, 43], under: "#7d818d" },
      right: { cap: [523, 362, 39, 31], under: "#c97f05" },
    },
  },
  {
    id: "x360",
    name: "Xbox 360",
    year: 2005,
    memory: "Virou o padrão dos controles de PC.",
    glow: "72 176 84",
    controls: [
      { id: "0", label: "A", input: [0], tone: { bg: "#4c9a10" } },
      { id: "1", label: "B", input: [1], tone: { bg: "#d4140c" } },
      { id: "2", label: "X", input: [2], tone: { bg: "#1b57cf" } },
      { id: "3", label: "Y", input: [3], tone: { bg: "#f39a05", fg: "#2b1a00" } },
      { id: "4", label: "LB", input: [4] },
      { id: "5", label: "RB", input: [5] },
      { id: "6", label: "LT", input: [6] },
      { id: "7", label: "RT", input: [7] },
      { id: "8", label: "Back", input: [8] },
      { id: "9", label: "Start", input: [9] },
      { id: "l3", label: "L3", input: [10] },
      { id: "r3", label: "R3", input: [11] },
    ],
    layout: {
      photo: "x360",
      width: 960,
      height: 858,
      spots: {
        0: [787, 345, 34, 33],
        1: [881, 308, 34, 32],
        2: [745, 260, 33, 32],
        3: [838, 221, 34, 31],
        8: [472, 177, 25, 21],
        9: [651, 236, 25, 22],
        16: [561, 207, 55, 50],
        12: [387, 239, 27, 25],
        13: [359, 334, 27, 25],
        14: [325, 272, 27, 25],
        15: [421, 301, 27, 25],
      },
      rims: {
        4: [378, 12, 82, 14, 6],
        5: [882, 168, 82, 14, 28],
        6: [360, -4, 64, 12, 2],
        7: [900, 150, 62, 12, 34],
      },
      left: { cap: [310, 93, 60, 55], under: "#26302f" },
      right: { cap: [613, 351, 62, 55], under: "#26302f" },
    },
  },
];

/** Os quatro sentidos do direcional, iguais em todo console. */
export const DPAD: readonly { id: string; button: number; axis: PadInput }[] = [
  { id: "up", button: 12, axis: axis(1, -1) },
  { id: "down", button: 13, axis: axis(1, 1) },
  { id: "left", button: 14, axis: axis(0, -1) },
  { id: "right", button: 15, axis: axis(0, 1) },
];

const ARROWS = ["↑", "↓", "←", "→"];
const LABELS: Record<PadKind, readonly string[]> = {
  xbox: ["A", "B", "X", "Y", "LB", "RB", "LT", "RT", "View", "Menu", "L3", "R3", ...ARROWS, "Xbox"],
  playstation: [
    "✕",
    "○",
    "□",
    "△",
    "L1",
    "R1",
    "L2",
    "R2",
    "Share",
    "Options",
    "L3",
    "R3",
    ...ARROWS,
    "PS",
  ],
  nintendo: ["B", "A", "Y", "X", "L", "R", "ZL", "ZR", "−", "+", "L3", "R3", ...ARROWS, "Home"],
  generic: [
    "A",
    "B",
    "X",
    "Y",
    "LB",
    "RB",
    "LT",
    "RT",
    "Select",
    "Start",
    "L3",
    "R3",
    ...ARROWS,
    "Home",
  ],
};

/** O que está escrito em cada botão do controle da pessoa. */
export function padLabels(kind: PadKind, own?: OwnPad): readonly string[] {
  // No PS5 o Share virou Create.
  if (own === "ds5") return LABELS[kind].map((label) => (label === "Share" ? "Create" : label));
  return LABELS[kind];
}

/** Qual foto representa o controle ligado. */
export function ownPadFor(pad: Pick<PadState, "id" | "kind">): OwnPad {
  if (pad.kind === "nintendo") return "swpro";
  if (pad.kind === "playstation") {
    return /dualsense|\bps5\b|0ce6|0df2/i.test(pad.id) ? "ds5" : "ds4";
  }
  return "xone";
}

/** Quanto um botão (ou direção) está apertado, de 0 a 1. */
export function inputLevel(pad: PadState | undefined, input: PadInput): number {
  if (!pad) return 0;
  if (typeof input === "number") return pad.values[input] ?? 0;
  const value = (pad.axes[input.axis] ?? 0) * input.sign;
  return value > 0.35 ? value : 0;
}
