import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * O filtro de TV antiga, pra ligar e desligar na Loja. O joguinho é
 * desenhado aqui mesmo, ponto por ponto, e não é de ninguém.
 */
const FILTERS = [
  { id: "tubo", label: "TV de tubo" },
  { id: "curvo", label: "Tubo curvo" },
  { id: "linhas", label: "Linhas leves" },
  { id: "sem", label: "Sem filtro" },
] as const;

const HERO = [
  [
    "...1111...",
    "..111111..",
    "..122122..",
    "..122222..",
    "...2222...",
    "..333333..",
    ".33333333.",
    ".2.3333.2.",
    "...4444...",
    "..44..44..",
    "..5....5..",
    ".55....55.",
  ],
  [
    "...1111...",
    "..111111..",
    "..122122..",
    "..122222..",
    "...2222...",
    "..333333..",
    ".33333333.",
    ".2.3333.2.",
    "...4444...",
    "...4444...",
    "...55.5...",
    "....555...",
  ],
];
const HERO_COLORS: Record<string, string> = {
  "1": "#7c3aed",
  "2": "#f7c9a0",
  "3": "#22c1a4",
  "4": "#2b3a8c",
  "5": "#f2f2f2",
};

const WIDTH = 176;
const HEIGHT = 132;
const GROUND = 108;

function drawGame(context: CanvasRenderingContext2D, seconds: number) {
  const fill = (color: string, x: number, y: number, w: number, h: number) => {
    context.fillStyle = color;
    context.fillRect(Math.round(x), Math.round(y), w, h);
  };
  ["#1b1450", "#2a1a6b", "#472385", "#7a2f8f", "#b8477f"].forEach((color, i) =>
    fill(color, 0, i * 22, WIDTH, 24),
  );
  for (let i = 0; i < 26; i++) {
    if ((i + Math.floor(seconds * 2)) % 9) {
      fill("#fff6d8", (i * 53 + 7) % WIDTH, (i * 29) % 52, 1, 1);
    }
  }
  // Lua: cada linha do círculo, com a mordida da sombra.
  for (let y = -10; y < 10; y += 1) {
    const half = Math.round(Math.sqrt(100 - (y + 0.5) ** 2));
    const bite = Math.round(Math.sqrt(Math.max(0, 81 - (y + 3.5) ** 2)));
    for (let x = -half; x < half; x += 1) {
      if (Math.abs(x + 0.5 - 6) >= bite) fill("#ffe9a8", 140 + x, 26 + y, 1, 1);
    }
  }
  // Montanhas em duas distâncias: a de trás anda mais devagar.
  const hills = (color: string, speed: number, base: number, tall: number, size: number) => {
    const shift = (seconds * speed) % size;
    for (let x = -size; x < WIDTH + size; x += size) {
      for (let row = 0; row < tall; row += 3) {
        const half = Math.round((row / tall) * (size / 2));
        fill(color, x - shift + size / 2 - half, base - tall + row, half * 2 + 2, 3);
      }
    }
  };
  hills("#351a5e", 6, GROUND, 46, 64);
  hills("#24104a", 14, GROUND, 28, 44);
  const move = (seconds * 42) % 16;
  for (let x = -16; x < WIDTH + 16; x += 16) {
    fill("#3ecf7a", x - move, GROUND, 16, 4);
    fill("#2aa35d", x - move, GROUND + 4, 16, 2);
    fill("#8a4b2a", x - move, GROUND + 6, 16, HEIGHT - GROUND);
    fill("#6d3820", x - move + 3, GROUND + 10, 5, 3);
    fill("#6d3820", x - move + 10, GROUND + 16, 4, 3);
  }
  for (let i = 0; i < 3; i++) {
    const x = WIDTH + 20 - ((seconds * 42 + i * 74) % 222);
    const width = [6, 4, 2, 4][Math.floor(seconds * 8 + i) % 4] ?? 6;
    fill("#ffd23e", x + (6 - width) / 2, 76, width, 8);
    if (width > 3) fill("#fff3b0", x + (6 - width) / 2 + 1, 77, 1, 5);
  }
  const jump = Math.max(0, Math.sin(seconds * 2.65)) * 24;
  const sprite = HERO[jump > 1 ? 0 : Math.floor(seconds * 9) % 2] ?? [];
  sprite.forEach((line, y) =>
    [...line].forEach((cell, x) => {
      const color = HERO_COLORS[cell];
      if (color) fill(color, 46 + x * 2, GROUND - 24 + y * 2 - jump, 2, 2);
    }),
  );
}

export function TubeDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("tubo");
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    let frame = 0;
    let visible = true;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
    });
    observer.observe(canvas);
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (visible) drawGame(context, now / 1000);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  return (
    <section className="ls-tube" aria-labelledby="ls-tube-title">
      <div className="ls-tube-tv" data-filter={filter}>
        <div className="ls-tube-screen">
          <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} aria-hidden="true" />
        </div>
      </div>
      <div>
        <h2 id="ls-tube-title" className="ls-h2">
          Os clássicos com cara de TV de tubo
        </h2>
        <p className="ls-text">
          Do jeito que eram no quarto: escolha o filtro e veja na TV ao lado. Vale nos jogos 2D.
        </p>
        <div role="group" aria-label="Filtro de TV" className="mt-6 flex flex-wrap gap-2">
          {FILTERS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
              className={cn(
                "h-11 rounded-xl px-4 text-sm font-bold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                filter === id
                  ? "bg-white text-[#0c0812]"
                  : "bg-white/[0.08] text-white/80 hover:bg-white/[0.14] hover:text-white",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
