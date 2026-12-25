/**
 * QR code do Pix, desenhado aqui mesmo: sem biblioteca, sem imagem pra
 * baixar e nítido em qualquer tamanho. Modo byte, correção M.
 */

// Correção por bloco e quantidade de blocos no nível M, por versão (1 a 40).
const ECC =
  "10 16 26 18 24 16 18 22 22 26 30 22 22 24 24 28 28 26 26 26 26 28 28 28 28 28 28 28 28 28 28 28 28 28 28 28 28 28 28 28"
    .split(" ")
    .map(Number);
const BLOCKS =
  "1 1 1 2 2 4 4 4 5 5 5 8 9 9 10 10 11 13 14 16 17 17 18 20 21 23 25 26 28 29 31 33 35 37 38 40 43 45 47 49"
    .split(" ")
    .map(Number);

const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i += 1) {
  EXP[i] = x;
  EXP[i + 255] = x;
  LOG[x] = i;
  x = x & 128 ? (x << 1) ^ 285 : x << 1;
}
const times = (a: number, b: number) => (a && b ? (EXP[(LOG[a] ?? 0) + (LOG[b] ?? 0)] ?? 0) : 0);

/** Bits que sobram pra dados e correção, tirando os desenhos fixos. */
function rawModules(version: number): number {
  let total = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const align = Math.floor(version / 7) + 2;
    total -= (25 * align - 10) * align - 55;
    if (version >= 7) total -= 36;
  }
  return total;
}

const capacity = (version: number) =>
  Math.floor(rawModules(version) / 8) - (ECC[version - 1] ?? 0) * (BLOCKS[version - 1] ?? 0);

function codewords(bytes: Uint8Array, version: number): number[] {
  const bits: number[] = [];
  const put = (value: number, size: number) => {
    for (let i = size - 1; i >= 0; i -= 1) bits.push((value >>> i) & 1);
  };
  put(4, 4);
  put(bytes.length, version < 10 ? 8 : 16);
  for (const byte of bytes) put(byte, 8);
  const room = capacity(version) * 8;
  put(0, Math.min(4, room - bits.length));
  put(0, (8 - (bits.length % 8)) % 8);
  for (let pad = 236; bits.length < room; pad ^= 236 ^ 17) put(pad, 8);

  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    data.push(bits.slice(i, i + 8).reduce((sum, bit) => (sum << 1) | bit, 0));
  }

  const count = BLOCKS[version - 1] ?? 1;
  const size = ECC[version - 1] ?? 0;
  // Polinômio da correção.
  const generator = new Array<number>(size).fill(0);
  generator[size - 1] = 1;
  for (let i = 0, root = 1; i < size; i += 1, root = times(root, 2)) {
    for (let j = 0; j < size; j += 1) {
      generator[j] = times(generator[j] ?? 0, root) ^ (generator[j + 1] ?? 0);
    }
  }
  const total = Math.floor(rawModules(version) / 8);
  const short = count - (total % count);
  const length = Math.floor(total / count) - size;
  const blocks: { data: number[]; ecc: number[] }[] = [];
  for (let i = 0, at = 0; i < count; i += 1) {
    const part = data.slice(at, at + length + (i < short ? 0 : 1));
    at += part.length;
    const ecc = new Array<number>(size).fill(0);
    for (const byte of part) {
      const factor = byte ^ (ecc.shift() ?? 0);
      ecc.push(0);
      for (let j = 0; j < size; j += 1) ecc[j] = (ecc[j] ?? 0) ^ times(generator[j] ?? 0, factor);
    }
    blocks.push({ data: part, ecc });
  }
  const out: number[] = [];
  for (let i = 0; i <= length; i += 1) {
    for (const block of blocks) if (i < block.data.length) out.push(block.data[i] ?? 0);
  }
  for (let i = 0; i < size; i += 1) for (const block of blocks) out.push(block.ecc[i] ?? 0);
  return out;
}

const MASKS: ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

/** Quanto mais mancha e repetição, pior de ler: fica a máscara de menor nota. */
function score(grid: boolean[][]): number {
  const size = grid.length;
  let points = 0;
  let dark = 0;
  const line = (get: (i: number) => boolean) => {
    let run = 1;
    let text = "";
    for (let i = 0; i < size; i += 1) {
      text += get(i) ? "1" : "0";
      if (i > 0 && get(i) === get(i - 1)) {
        run += 1;
        if (run === 5) points += 3;
        else if (run > 5) points += 1;
      } else run = 1;
    }
    for (const bad of ["10111010000", "00001011101"]) {
      for (let at = text.indexOf(bad); at >= 0; at = text.indexOf(bad, at + 1)) points += 40;
    }
  };
  for (let a = 0; a < size; a += 1) {
    line((i) => grid[a]?.[i] ?? false);
    line((i) => grid[i]?.[a] ?? false);
    for (let b = 0; b < size; b += 1) {
      const cell = grid[a]?.[b];
      if (cell) dark += 1;
      if (
        a + 1 < size &&
        b + 1 < size &&
        cell === grid[a]?.[b + 1] &&
        cell === grid[a + 1]?.[b] &&
        cell === grid[a + 1]?.[b + 1]
      ) {
        points += 3;
      }
    }
  }
  return points + Math.floor(Math.abs((dark * 20) / (size * size) - 10)) * 10;
}

/** Texto em quadradinhos (true é escuro), linha por linha. */
export function qrMatrix(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  let version = 1;
  while (version < 40 && capacity(version) * 8 < 4 + (version < 10 ? 8 : 16) + bytes.length * 8) {
    version += 1;
  }
  const size = version * 4 + 17;
  const grid = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const fixed = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const set = (x: number, y: number, dark: boolean) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    (grid[y] as boolean[])[x] = dark;
    (fixed[y] as boolean[])[x] = true;
  };

  for (let i = 0; i < size; i += 1) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  for (const [cx, cy] of [
    [3, 3],
    [size - 4, 3],
    [3, size - 4],
  ] as const) {
    for (let dy = -4; dy <= 4; dy += 1) {
      for (let dx = -4; dx <= 4; dx += 1) {
        const ring = Math.max(Math.abs(dx), Math.abs(dy));
        set(cx + dx, cy + dy, ring !== 2 && ring !== 4);
      }
    }
  }
  if (version > 1) {
    const count = Math.floor(version / 7) + 2;
    const step = Math.floor((version * 8 + count * 3 + 5) / (count * 4 - 4)) * 2;
    const spots = [6];
    for (let i = 0, at = size - 7; i < count - 1; i += 1, at -= step) spots.splice(1, 0, at);
    const last = spots.length - 1;
    spots.forEach((cx, i) =>
      spots.forEach((cy, j) => {
        if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return;
        for (let dy = -2; dy <= 2; dy += 1) {
          for (let dx = -2; dx <= 2; dx += 1) {
            set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
          }
        }
      }),
    );
  }
  if (version >= 7) {
    let rest = version;
    for (let i = 0; i < 12; i += 1) rest = (rest << 1) ^ ((rest >>> 11) * 0x1f25);
    const bits = (version << 12) | rest;
    for (let i = 0; i < 18; i += 1) {
      const dark = ((bits >>> i) & 1) === 1;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      set(a, b, dark);
      set(b, a, dark);
    }
  }
  const format = (mask: number) => {
    // Nível M vale 0 nos dois primeiros bits.
    let rest = mask;
    for (let i = 0; i < 10; i += 1) rest = (rest << 1) ^ ((rest >>> 9) * 0x537);
    const bits = ((mask << 10) | rest) ^ 0x5412;
    const bit = (i: number) => ((bits >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i += 1) set(8, i, bit(i));
    set(8, 7, bit(6));
    set(8, 8, bit(7));
    set(7, 8, bit(8));
    for (let i = 9; i < 15; i += 1) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i += 1) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i += 1) set(8, size - 15 + i, bit(i));
    set(8, size - 8, true);
  };
  format(0);

  const words = codewords(bytes, version);
  let at = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step += 1) {
      for (let j = 0; j < 2; j += 1) {
        const x = right - j;
        const y = ((right + 1) & 2) === 0 ? size - 1 - step : step;
        if (fixed[y]?.[x] || at >= words.length * 8) continue;
        (grid[y] as boolean[])[x] = (((words[at >>> 3] ?? 0) >>> (7 - (at & 7))) & 1) === 1;
        at += 1;
      }
    }
  }

  const flip = (mask: number) => {
    const rule = MASKS[mask];
    if (!rule) return;
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        if (!fixed[y]?.[x] && rule(x, y)) (grid[y] as boolean[])[x] = !grid[y]?.[x];
      }
    }
  };
  let best = 0;
  let lowest = Infinity;
  for (let mask = 0; mask < 8; mask += 1) {
    flip(mask);
    format(mask);
    const points = score(grid);
    if (points < lowest) {
      lowest = points;
      best = mask;
    }
    flip(mask);
  }
  flip(best);
  format(best);
  return grid;
}

export function QrCode({ text, label }: { text: string; label: string }) {
  const grid = qrMatrix(text);
  const size = grid.length;
  let path = "";
  grid.forEach((row, y) => {
    for (let x = 0; x < size; x += 1) {
      if (!row[x] || (x > 0 && row[x - 1])) continue;
      let end = x;
      while (row[end + 1]) end += 1;
      path += `M${x} ${y}h${end - x + 1}v1h-${end - x + 1}z`;
    }
  });
  return (
    <svg
      viewBox={`-3 -3 ${size + 6} ${size + 6}`}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
    >
      <rect x={-3} y={-3} width={size + 6} height={size + 6} fill="#fff" />
      <path d={path} fill="#140a26" />
    </svg>
  );
}
