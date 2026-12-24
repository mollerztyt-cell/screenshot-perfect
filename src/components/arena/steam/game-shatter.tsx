import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { getBigPictureAudioContext } from "@/lib/big-picture-audio";
import { getSettings } from "@/lib/settings";

const BREAK_MS = 1150;
const JOIN_MS = 820;

type Point = readonly [x: number, y: number];

type Shard = {
  /** Os três cantos na capa, de 0 a 1. */
  corners: readonly [Point, Point, Point];
  /** O meio do caco, por onde ele gira. */
  u: number;
  v: number;
  /** Pra onde voa, em larguras de capa, quanto gira e quantas vezes vira. */
  dx: number;
  dy: number;
  spin: number;
  flip: number;
  /** Quando começa, de 0 a 0.35: a quebra se espalha a partir de um ponto. */
  wait: number;
};

type Burst = {
  image: HTMLImageElement | null;
  tint: string;
  x: number;
  y: number;
  width: number;
  height: number;
  start: number;
  joining: boolean;
  shards: Shard[];
};

export type ShatterHandle = {
  /** Parte a capa em pedaços, ali onde ela está. O atraso é em ms. */
  shatter: (cover: HTMLElement, tint: string, delay?: number) => void;
  /** O contrário: os pedaços voltam e montam a capa. */
  join: (cover: HTMLElement, tint: string, onDone: () => void) => void;
};

/** Uma malha torta de triângulos: cacos de vidro, não quadradinhos. */
const makeShards = (columns: number, rows: number): Shard[] => {
  const hitX = 0.25 + Math.random() * 0.5;
  const hitY = 0.25 + Math.random() * 0.5;
  const bend = (step: number, steps: number) =>
    step === 0 || step === steps ? step / steps : (step + (Math.random() - 0.5) * 0.72) / steps;
  const grid: Point[][] = Array.from({ length: rows + 1 }, (_, row) =>
    Array.from({ length: columns + 1 }, (_, column) => [bend(column, columns), bend(row, rows)]),
  );
  const shards: Shard[] = [];
  const add = (...corners: [Point, Point, Point]) => {
    const u = (corners[0][0] + corners[1][0] + corners[2][0]) / 3;
    const v = (corners[0][1] + corners[1][1] + corners[2][1]) / 3;
    const push = 0.5 + Math.random() * 1.1;
    shards.push({
      corners,
      u,
      v,
      dx: (u - hitX) * push * 2.1 + (Math.random() - 0.5) * 0.5,
      dy: (v - hitY) * push * 1.5 - 0.3 - Math.random() * 0.5,
      spin: (Math.random() - 0.5) * 7,
      flip: (Math.random() - 0.5) * 11,
      wait: Math.min(0.35, Math.hypot(u - hitX, v - hitY) * 0.42),
    });
  };
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const a = grid[row]?.[column];
      const b = grid[row]?.[column + 1];
      const c = grid[row + 1]?.[column];
      const d = grid[row + 1]?.[column + 1];
      if (!a || !b || !c || !d) continue;
      if (Math.random() < 0.5) {
        add(a, b, c);
        add(b, d, c);
      } else {
        add(a, b, d);
        add(a, d, c);
      }
    }
  }
  return shards;
};

/** Vidro quebrando (ou se juntando), feito na hora, sem arquivo de áudio. */
export function playGlass(joining: boolean) {
  try {
    if (!getSettings().interfaceSounds) return;
    const audio = getBigPictureAudioContext();
    if (!audio || audio.state !== "running") return;
    const now = audio.currentTime;
    const length = joining ? 0.55 : 0.5;
    const noise = audio.createBuffer(1, audio.sampleRate * length, audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let index = 0; index < data.length; index += 1) {
      const t = index / data.length;
      data[index] = (Math.random() * 2 - 1) * (joining ? t ** 3 : (1 - t) ** 5);
    }
    const source = audio.createBufferSource();
    source.buffer = noise;
    const filter = audio.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 2600;
    const level = audio.createGain();
    level.gain.value = 0.11;
    source.connect(filter).connect(level).connect(audio.destination);
    source.start(now);
    // Os cacos: tinidos agudos, espalhados.
    for (let shard = 0; shard < 9; shard += 1) {
      const at = now + (joining ? length * (0.4 + Math.random() * 0.6) : Math.random() ** 2 * 0.4);
      const tone = audio.createOscillator();
      const fade = audio.createGain();
      tone.frequency.value = 2400 + Math.random() * 4600;
      fade.gain.setValueAtTime(0.018, at);
      fade.gain.exponentialRampToValueAtTime(0.0001, at + 0.16);
      tone.connect(fade).connect(audio.destination);
      tone.start(at);
      tone.stop(at + 0.18);
    }
  } catch {
    // Sem áudio, quebra em silêncio.
  }
}

/** Uma folha transparente por cima de tudo, onde os pedaços voam. */
export function ShatterLayer({ ref }: { ref: Ref<ShatterHandle> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const bursts = useRef<Burst[]>([]);
  const frame = useRef(0);

  const draw = () => {
    frame.current = 0;
    const node = canvas.current;
    const paint = node?.getContext("2d");
    if (!node || !paint) return;
    const now = performance.now();
    const scale = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.round(node.clientWidth * scale);
    const height = Math.round(node.clientHeight * scale);
    if (node.width !== width || node.height !== height) {
      node.width = width;
      node.height = height;
    }
    paint.setTransform(scale, 0, 0, scale, 0, 0);
    paint.clearRect(0, 0, node.clientWidth, node.clientHeight);

    bursts.current = bursts.current.filter((burst) => {
      const life = (now - burst.start) / (burst.joining ? JOIN_MS : BREAK_MS);
      if (life >= 1) return false;
      const time = Math.max(0, burst.joining ? 1 - life : life);
      // A capa pode acabar de baixar com os pedaços já no ar.
      const image = burst.image && burst.image.naturalWidth > 0 ? burst.image : null;
      for (const shard of burst.shards) {
        const t = Math.max(0, Math.min(1, (time - shard.wait) / (1 - shard.wait)));
        // Sai rápido e perde força; a gravidade ganha no fim.
        const out = 1 - (1 - t) ** 2.4;
        const x = burst.x + (shard.u + shard.dx * out) * burst.width;
        const y =
          burst.y +
          shard.v * burst.height +
          shard.dy * burst.width * out +
          (burst.joining ? 0 : t * t * burst.height * 1.25);
        const size = 1 - t * 0.35;
        paint.save();
        paint.globalAlpha = 1 - t ** 2.4;
        paint.translate(x, y);
        paint.rotate(shard.spin * out);
        // Virar de lado achata o caco, como um vidro girando no ar.
        paint.scale(size * Math.cos(shard.flip * out), size);
        paint.beginPath();
        for (const [u, v] of shard.corners)
          paint.lineTo((u - shard.u) * burst.width, (v - shard.v) * burst.height);
        paint.closePath();
        if (t > 0) {
          // A borda acende na hora em que trinca.
          paint.strokeStyle = `rgb(255 255 255 / ${Math.max(0.12, 0.9 - t * 3)})`;
          paint.lineWidth = 1.4;
          paint.stroke();
        }
        if (image) {
          paint.clip();
          paint.drawImage(
            image,
            -shard.u * burst.width,
            -shard.v * burst.height,
            burst.width,
            burst.height,
          );
        } else {
          paint.fillStyle = burst.tint;
          paint.fill();
        }
        paint.restore();
      }
      return true;
    });
    if (bursts.current.length > 0) frame.current = requestAnimationFrame(draw);
  };

  const add = (cover: HTMLElement, tint: string, joining: boolean, delay: number) => {
    const box = cover.getBoundingClientRect();
    const layer = canvas.current?.getBoundingClientRect();
    if (!layer || box.width === 0) return;
    bursts.current.push({
      image: cover.querySelector("img"),
      tint,
      x: box.left - layer.left,
      y: box.top - layer.top,
      width: box.width,
      height: box.height,
      start: performance.now() + delay,
      joining,
      // Quebrando muitas de uma vez, cacos maiores: a máquina agradece.
      shards: bursts.current.length < 5 ? makeShards(7, 10) : makeShards(4, 6),
    });
    if (!frame.current) frame.current = requestAnimationFrame(draw);
  };

  useImperativeHandle(ref, () => ({
    shatter: (cover, tint, delay = 0) => add(cover, tint, false, delay),
    join: (cover, tint, onDone) => {
      add(cover, tint, true, 0);
      // O relógio avisa o fim, não o desenho: com a janela escondida o
      // navegador para de desenhar e a capa nunca apareceria.
      window.setTimeout(onDone, JOIN_MS);
    },
  }));
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  return <canvas ref={canvas} className="sg-shatter" aria-hidden="true" />;
}
