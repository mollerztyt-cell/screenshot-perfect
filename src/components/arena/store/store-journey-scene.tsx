import { planOf } from "@/components/arena/access/plans";

/**
 * O corredor da viagem, desenhado num canvas: arcos de luz, chão, os
 * pedestais dos consoles e o portal. As medidas são "passos": um passo é
 * mais ou menos um metro na frente da câmera.
 */
export type Stop = {
  /** Nome do console na biblioteca. */
  id: string;
  name: string;
  year: number;
  /** Largura na vitrine: portátil é menor que console de mesa. */
  size?: number;
};

/** Em ordem de ano. Os que só vêm no Infinity ficam no fim, depois do portal. */
export const STOPS: readonly Stop[] = [
  { id: "ATARI 2600", name: "Atari", year: 1977 },
  { id: "NES", name: "NES", year: 1983 },
  { id: "Master System", name: "Master System", year: 1985 },
  { id: "PC Engine", name: "PC Engine", year: 1987, size: 0.85 },
  { id: "MEGA DRIVE", name: "Mega Drive", year: 1988 },
  { id: "GAME BOY", name: "Game Boy", year: 1989, size: 0.52 },
  { id: "SUPER NINTENDO", name: "Super Nintendo", year: 1990 },
  { id: "NEO GEO", name: "Neo Geo", year: 1990, size: 0.62 },
  { id: "3DO", name: "3DO", year: 1993 },
  { id: "SEGA SATURN", name: "Sega Saturn", year: 1994 },
  { id: "PlayStation", name: "PlayStation", year: 1994 },
  { id: "NINTENDO 64", name: "Nintendo 64", year: 1996 },
  { id: "GAME BOY COLOR", name: "Game Boy Color", year: 1998, size: 0.48 },
  { id: "Dreamcast", name: "Dreamcast", year: 1998 },
  { id: "PS2", name: "PlayStation 2", year: 2000, size: 0.72 },
  { id: "GAME BOY ADVANCE", name: "Game Boy Advance", year: 2001, size: 0.7 },
  { id: "GAMECUBE", name: "GameCube", year: 2001 },
  { id: "XBOX", name: "Xbox", year: 2001 },
  { id: "NINTENDO DS", name: "Nintendo DS", year: 2004, size: 0.65 },
  { id: "PSP", name: "PSP", year: 2004, size: 0.8 },
  { id: "XBOX 360", name: "Xbox 360", year: 2005 },
  { id: "PS3", name: "PlayStation 3", year: 2006 },
  { id: "Wii", name: "Wii", year: 2006, size: 0.72 },
  { id: "3DS", name: "Nintendo 3DS", year: 2011, size: 0.65 },
  { id: "Wii U", name: "Wii U", year: 2012 },
  { id: "PS4", name: "PlayStation 4", year: 2013 },
  { id: "XBOX ONE", name: "Xbox One", year: 2013, size: 0.95 },
  { id: "SWITCH", name: "Nintendo Switch", year: 2017, size: 0.95 },
  { id: "PS5", name: "PlayStation 5", year: 2020, size: 0.42 },
];
export const LEGACY_STOPS = STOPS.filter((stop) => planOf(stop.id) === "legacy").length;

export type View = {
  w: number;
  h: number;
  /** Quanto a pessoa já andou, em passos. */
  cam: number;
  speed: number;
  /** Mouse, de -1 a 1: a cabeça vira de leve. */
  lookX: number;
  lookY: number;
};

const FIRST_Z = 3.3;
export const STEP_Z = 0.62;
/** Espaço vazio em volta do portal. */
const GATE_ROOM = 1.7;
export const GATE_Z = FIRST_Z + LEGACY_STOPS * STEP_Z + 0.5;

const FLOOR = 0.64;
const TABLE = FLOOR - 0.24;
const CEILING = -1.02;
const WALL = 1.55;
const FAR = 9;
const AMBER = [255, 168, 40] as const;
const VIOLET = [143, 104, 255] as const;
type Color = readonly [number, number, number];

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const rgba = ([r, g, b]: Color, alpha: number) => `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
const mix = (a: Color, b: Color, t: number): Color => [
  Math.round(a[0] + (b[0] - a[0]) * t),
  Math.round(a[1] + (b[1] - a[1]) * t),
  Math.round(a[2] + (b[2] - a[2]) * t),
];

/** Lugar de cada console: um de cada lado, sempre avançando. */
export const placeOf = (index: number) => ({
  side: index % 2 ? 1 : -1,
  z: FIRST_Z + index * STEP_Z + (index >= LEGACY_STOPS ? GATE_ROOM : 0),
});

/** Tela em pé: o corredor estreita junto. */
const narrow = ({ w, h }: View) => clamp(w / Math.max(1, h) / 1.3, 0.36, 1);
const focalOf = ({ h }: View) => h * 0.76;

/** Largura de um console a um passo de distância, em pixels. */
export const itemWidth = (view: View) => focalOf(view) * 0.78 * Math.max(0.5, narrow(view));

/** Do corredor pra tela. `side` vai de -1 (esquerda) a 1 (direita). */
export function project(view: View, side: number, z: number, y = TABLE) {
  const focal = focalOf(view) / z;
  return {
    x: view.w / 2 + (side * 1.04 * narrow(view) - view.lookX * 0.12) * focal,
    y: view.h * 0.4 + (y - view.lookY * 0.06) * focal,
    scale: 1 / z,
  };
}

type Mote = { side: number; y: number; z: number; size: number };
export function makeDust(): Mote[] {
  return Array.from({ length: 110 }, () => ({
    side: (Math.random() * 2 - 1) * 1.5,
    y: CEILING + Math.random() * (FLOOR - CEILING),
    z: 0.4 + Math.random() * (FAR - 0.4),
    size: 0.6 + Math.random() * 1.6,
  }));
}

export function drawCorridor(g: CanvasRenderingContext2D, view: View, dust: Mote[], step: number) {
  const { w, h, cam } = view;
  const gate = GATE_Z - cam;
  const colorAt = (z: number) => (z < gate ? AMBER : VIOLET);
  const mood = mix(AMBER, VIOLET, clamp((3.6 - gate) / 2.2));
  const end = project(view, 0, FAR, 0);

  g.globalCompositeOperation = "source-over";
  g.fillStyle = "#07060c";
  g.fillRect(0, 0, w, h);

  // Luz lá no fundo.
  const glow = g.createRadialGradient(end.x, end.y, 0, end.x, end.y, h * 0.75);
  glow.addColorStop(0, rgba(mood, 0.42));
  glow.addColorStop(0.35, rgba(mood, 0.13));
  glow.addColorStop(1, rgba(mood, 0));
  g.fillStyle = glow;
  g.fillRect(0, 0, w, h);

  // Chão encerado: pega a luz do fundo.
  const far = [project(view, -WALL, FAR, FLOOR), project(view, WALL, FAR, FLOOR)] as const;
  const close = [project(view, -WALL, 0.3, FLOOR), project(view, WALL, 0.3, FLOOR)] as const;
  const shine = g.createLinearGradient(0, far[0].y, 0, h);
  shine.addColorStop(0, rgba(mood, 0.36));
  shine.addColorStop(0.3, rgba(mood, 0.09));
  shine.addColorStop(1, "rgba(7, 6, 12, 0.7)");
  polygon(g, [far[0], far[1], close[1], close[0]]);
  g.fillStyle = shine;
  g.fill();

  g.globalCompositeOperation = "lighter";

  // Fitas de luz no canto do chão e do teto, até o fim do corredor.
  for (const y of [FLOOR, CEILING]) {
    for (const side of [-WALL, WALL]) {
      const stops = [0.3, clamp(gate, 0.3, FAR), FAR] as const;
      for (const [from, to] of [
        [stops[0], stops[1]],
        [stops[1], stops[2]],
      ] as const) {
        if (to - from < 0.01) continue;
        const a = project(view, side, from, y);
        const b = project(view, side, to, y);
        ribbon(g, a, b, 5 / from, 5 / to, colorAt((from + to) / 2), y === FLOOR ? 0.95 : 0.4);
      }
    }
  }

  // De trás pra frente: arcos, pedestais e portal.
  const parts: { z: number; draw: () => void }[] = [];
  const rib = STEP_Z * 2;
  for (let n = Math.ceil((cam + 0.35) / rib); n * rib - cam < FAR; n++) {
    const z = n * rib - cam;
    if (Math.abs(z - gate) < 0.5) continue;
    parts.push({ z, draw: () => arch(g, view, z, colorAt(z)) });
  }
  for (let i = 0; i <= STOPS.length; i++) {
    const spot = placeOf(i);
    const z = spot.z - cam;
    if (z > 0.34 && z < 7.5) {
      parts.push({ z, draw: () => pedestal(g, view, spot.side, z, colorAt(z)) });
    }
  }
  if (gate > 0.2 && gate < FAR) parts.push({ z: gate, draw: () => portal(g, view, gate) });
  for (const part of parts.sort((a, b) => b.z - a.z)) part.draw();

  // Poeira que vira risco quando a pessoa acelera.
  g.globalCompositeOperation = "lighter";
  g.lineCap = "round";
  for (const mote of dust) {
    mote.z -= view.speed * step + 0.05 * step;
    if (mote.z < 0.35) mote.z += FAR - 0.4;
    if (mote.z > FAR) mote.z -= FAR - 0.4;
    const a = project(view, mote.side, mote.z, mote.y);
    const b = project(view, mote.side, mote.z + 0.012 + Math.abs(view.speed) * 0.035, mote.y);
    g.strokeStyle = rgba(mix(colorAt(mote.z), [255, 255, 255], 0.55), clamp(1.5 / mote.z, 0, 0.6));
    g.lineWidth = Math.min(3.2, (mote.size * 1.5) / mote.z);
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.lineTo(b.x, b.y);
    g.stroke();
  }
  g.globalCompositeOperation = "source-over";
}

type Point = { x: number; y: number };
function polygon(g: CanvasRenderingContext2D, points: readonly Point[]) {
  g.beginPath();
  points.forEach((point, i) => (i ? g.lineTo(point.x, point.y) : g.moveTo(point.x, point.y)));
  g.closePath();
}

/** Faixa que afina com a distância, com brilho em volta. */
function ribbon(
  g: CanvasRenderingContext2D,
  a: Point,
  b: Point,
  wide: number,
  thin: number,
  color: Color,
  alpha: number,
) {
  const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const nx = -(b.y - a.y) / length;
  const ny = (b.x - a.x) / length;
  for (const [grow, share] of [
    [7, 0.07],
    [3, 0.16],
    [1, 1],
  ] as const) {
    const p = (wide * grow) / 2;
    const q = (thin * grow) / 2;
    polygon(g, [
      { x: a.x + nx * p, y: a.y + ny * p },
      { x: b.x + nx * q, y: b.y + ny * q },
      { x: b.x - nx * q, y: b.y - ny * q },
      { x: a.x - nx * p, y: a.y - ny * p },
    ]);
    g.fillStyle = rgba(share === 1 ? mix(color, [255, 255, 255], 0.3) : color, alpha * share);
    g.fill();
  }
}

function arch(g: CanvasRenderingContext2D, view: View, z: number, color: Color) {
  const a = project(view, -WALL, z, CEILING);
  const b = project(view, WALL, z, FLOOR);
  const alpha = clamp((FAR - z) / 4) * clamp((z - 0.35) / 0.8);
  g.globalCompositeOperation = "lighter";
  g.lineJoin = "round";
  for (const [grow, share] of [
    [9, 0.05],
    [4, 0.12],
    [1, 0.75],
  ] as const) {
    g.lineWidth = (3.4 * grow) / z;
    g.strokeStyle = rgba(color, alpha * share);
    g.beginPath();
    g.moveTo(a.x, b.y);
    g.lineTo(a.x, a.y);
    g.lineTo(b.x, a.y);
    g.lineTo(b.x, b.y);
    g.stroke();
  }
}

/** Mesa do console: escura, com a fita de luz na borda e o facho de cima. */
function pedestal(g: CanvasRenderingContext2D, view: View, side: number, z: number, color: Color) {
  const lit = clamp((4.6 - z) / 1.9, 0.1);
  const alpha = clamp((7.5 - z) / 1.6) * clamp((z - 0.34) / 0.3);
  const half = 0.43;
  const back = z + 0.34;
  const corner = (x: number, at: number, y: number) => project(view, side + x, at, y);
  const frontLeft = corner(-half, z, TABLE);
  const frontRight = corner(half, z, TABLE);
  const top = [frontLeft, frontRight, corner(half, back, TABLE), corner(-half, back, TABLE)];
  const lowLeft = corner(-half, z, FLOOR);
  const lowRight = corner(half, z, FLOOR);
  const inner = side < 0 ? half : -half;
  g.globalCompositeOperation = "source-over";
  g.globalAlpha = alpha;

  polygon(g, [
    corner(inner, z, TABLE),
    corner(inner, back, TABLE),
    corner(inner, back, FLOOR),
    corner(inner, z, FLOOR),
  ]);
  g.fillStyle = "#0d0b15";
  g.fill();
  const face = g.createLinearGradient(0, frontLeft.y, 0, lowLeft.y);
  face.addColorStop(0, "#2a2539");
  face.addColorStop(1, "#0e0c17");
  polygon(g, [frontLeft, frontRight, lowRight, lowLeft]);
  g.fillStyle = face;
  g.fill();
  polygon(g, top);
  g.fillStyle = "#1b1728";
  g.fill();

  g.globalCompositeOperation = "lighter";
  polygon(g, top);
  g.fillStyle = rgba(color, 0.42 * lit);
  g.fill();
  ribbon(g, frontLeft, frontRight, 4 / z, 4 / z, color, 0.25 + 0.75 * lit);

  // Facho de luz do teto até a mesa.
  const lamp = corner(0, z + 0.17, CEILING);
  const beam = g.createLinearGradient(0, lamp.y, 0, frontLeft.y);
  beam.addColorStop(0, rgba(mix(color, [255, 255, 255], 0.35), 0.24 * lit));
  beam.addColorStop(1, rgba(color, 0.03 * lit));
  const spread = (frontRight.x - frontLeft.x) * 0.12;
  polygon(g, [
    { x: lamp.x - spread, y: lamp.y },
    { x: lamp.x + spread, y: lamp.y },
    frontRight,
    frontLeft,
  ]);
  g.fillStyle = beam;
  g.fill();
  g.globalAlpha = 1;
}

/** O portal do Infinity: moldura acesa e uma cortina de luz no meio. */
function portal(g: CanvasRenderingContext2D, view: View, z: number) {
  const out = [project(view, -WALL, z, CEILING), project(view, WALL, z, FLOOR)] as const;
  const inn = [
    project(view, -WALL * 0.86, z, CEILING + 0.22),
    project(view, WALL * 0.86, z, FLOOR),
  ] as const;
  const alpha = clamp((FAR - z) / 3) * clamp((z - 0.2) / 0.4);
  g.globalCompositeOperation = "lighter";
  g.globalAlpha = alpha;

  const veil = g.createLinearGradient(0, inn[0].y, 0, inn[1].y);
  veil.addColorStop(0, rgba(VIOLET, 0.5));
  veil.addColorStop(0.55, rgba(VIOLET, 0.16));
  veil.addColorStop(1, rgba(VIOLET, 0.42));
  g.fillStyle = veil;
  g.fillRect(inn[0].x, inn[0].y, inn[1].x - inn[0].x, inn[1].y - inn[0].y);

  g.beginPath();
  g.rect(out[0].x, out[0].y, out[1].x - out[0].x, out[1].y - out[0].y);
  g.rect(inn[0].x, inn[0].y, inn[1].x - inn[0].x, inn[1].y - inn[0].y);
  g.fillStyle = rgba(VIOLET, 0.55);
  g.fill("evenodd");
  for (const [grow, share] of [
    [10, 0.08],
    [4, 0.2],
    [1, 1],
  ] as const) {
    g.lineWidth = (4 * grow) / z;
    g.strokeStyle = rgba(mix(VIOLET, [255, 255, 255], share === 1 ? 0.6 : 0), share);
    g.strokeRect(inn[0].x, inn[0].y, inn[1].x - inn[0].x, inn[1].y - inn[0].y);
  }
  g.globalAlpha = 1;
}
