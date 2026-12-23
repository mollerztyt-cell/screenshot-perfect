import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ChevronsLeftRight, Monitor, Smartphone } from "lucide-react";
import { assetUrl } from "@/lib/assets";
import { cn } from "@/lib/utils";

/**
 * As cenas da Loja: em vez de ler o que o produto faz, a pessoa mexe nele.
 * - Comfort: arrasta e vê o mesmo jogo no Baixo e no Ultra.
 * - Mobile: o jogo sai do PC e acende na tela do celular.
 * - Licença: escreve o nome e o cartão já fica pronto pra dar.
 */

/* ------------------------------------------------------------------ */
/* Comfort                                                              */
/* ------------------------------------------------------------------ */

type ComfortGame = { name: string; photo: string };

/** Captura do jogo na RAWG, a mesma fonte das artes do Big Picture. */
const COMFORT_GAME: ComfortGame = {
  name: "The Last of Us",
  photo: "https://media.rawg.io/media/screenshots/9ce/9ce9018611e2931782b87ef8b4bcd012.jpeg?loja=1",
};
/** Versão leve: capinha da prateleira e fundo enquanto a grande chega. */
export const COMFORT_THUMB =
  "https://media.rawg.io/media/resize/420/-/screenshots/9ce/9ce9018611e2931782b87ef8b4bcd012.jpeg";
/** Sem internet ou se a captura sair do ar: a arte que já mora no projeto. */
const COMFORT_BACKUP: ComfortGame = { name: "", photo: "/images/comfort-clarity.webp" };

const CUT_MIN = 40;
const CUT_MAX = 97;
const CUT_START = 51;

const LOW_WIDTH = 800;
const LOW_HEIGHT = 450;
/** Lado do pedacinho comparado: quanto maior, mais lavada fica a textura. */
const PATCH = 3;
/** Poucas cores, como nos consoles antigos: o céu fica em faixas. */
const COLOR_STEP = 14;

/**
 * Deixa a cena com cara de gráfico velho sem virar quadradão: cada ponto
 * pega a cor do pedacinho mais liso em volta dele. O contorno continua lá,
 * mas o detalhe da textura some. Depois a cor desbota.
 */
function wornGraphics(frame: ImageData) {
  const { data, width, height } = frame;
  const from = Uint8ClampedArray.from(data);
  const pixel = (i: number) => from[i] ?? 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let calmest = Infinity;
      let red = 0;
      let green = 0;
      let blue = 0;
      // Os 4 pedacinhos que têm este ponto num canto.
      for (let side = 0; side < 4; side++) {
        const left = side % 2 ? x : x - PATCH + 1;
        const top = side < 2 ? y : y - PATCH + 1;
        if (left < 0 || top < 0 || left + PATCH > width || top + PATCH > height) continue;
        let r = 0;
        let g = 0;
        let b = 0;
        let squares = 0;
        for (let row = top; row < top + PATCH; row++) {
          for (let i = (row * width + left) * 4, n = 0; n < PATCH; n++, i += 4) {
            const light = pixel(i) + pixel(i + 1) + pixel(i + 2);
            r += pixel(i);
            g += pixel(i + 1);
            b += pixel(i + 2);
            squares += light * light;
          }
        }
        const noise = squares - (r + g + b) ** 2 / PATCH ** 2;
        if (noise < calmest) {
          calmest = noise;
          red = r;
          green = g;
          blue = b;
        }
      }
      const gray = (red + green + blue) / 3;
      const to = (y * width + x) * 4;
      const fade = (total: number) => {
        const washed = (gray + (total - gray) * 0.7) / PATCH ** 2;
        const flat = ((washed - 80) * 0.86 + 80) * 1.5 + 14;
        return Math.round(flat / COLOR_STEP) * COLOR_STEP;
      };
      data[to] = fade(red);
      data[to + 1] = fade(green);
      data[to + 2] = fade(blue);
    }
  }
}

const lowCache = new Map<string, string>();

async function lowQuality(src: string): Promise<string> {
  const ready = lowCache.get(src);
  if (ready) return ready;
  const image = new window.Image();
  // Sem isto o navegador não deixa ler os pontos de imagem de outro site.
  image.crossOrigin = "anonymous";
  image.src = src;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = LOW_WIDTH;
  canvas.height = LOW_HEIGHT;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("sem canvas");
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, LOW_WIDTH, LOW_HEIGHT);
  const frame = context.getImageData(0, 0, LOW_WIDTH, LOW_HEIGHT);
  wornGraphics(frame);
  context.putImageData(frame, 0, 0);
  const low = canvas.toDataURL("image/png");
  lowCache.set(src, low);
  return low;
}

function useComfortGame(): (ComfortGame & { low: string }) | null {
  const [game, setGame] = useState<(ComfortGame & { low: string }) | null>(null);
  useEffect(() => {
    let alive = true;
    const load = async ({ name, photo }: ComfortGame) => {
      const src = assetUrl(photo);
      const low = await lowQuality(src);
      if (alive) setGame({ name, photo: src, low });
    };
    load(COMFORT_GAME)
      .catch(() => load(COMFORT_BACKUP))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return game;
}

/** Poeira na luz, só do lado do Ultra: a cena parada ganha vida. */
function Motes() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const motes = Array.from({ length: 70 }, () => ({
      x: Math.random(),
      y: Math.random(),
      size: 0.7 + Math.random() * 1.7,
      phase: Math.random() * 6.3,
      speed: 0.006 + Math.random() * 0.016,
    }));
    let frame = 0;
    let previous = performance.now();
    const resize = () => {
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      const step = Math.min(50, now - previous) / 1000;
      previous = now;
      const { width, height } = canvas;
      context.clearRect(0, 0, width, height);
      for (const mote of motes) {
        mote.y -= step * mote.speed;
        mote.x += step * 0.012 * Math.sin(now / 2600 + mote.phase);
        if (mote.y < -0.02) {
          mote.y = 1.02;
          mote.x = Math.random();
        }
        const glow = 0.5 + 0.5 * Math.sin(now / 900 + mote.phase);
        context.fillStyle = `rgba(255, 224, 170, ${0.12 + glow * 0.5})`;
        context.beginPath();
        context.arc(mote.x * width, mote.y * height, mote.size, 0, 6.3);
        context.fill();
      }
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);
  return <canvas ref={canvasRef} className="ls-motes" />;
}

export function ComfortScene() {
  const game = useComfortGame();
  const [cut, setCut] = useState(100);
  const [dragging, setDragging] = useState(false);

  // Abre no Baixo e o Ultra entra varrendo: a diferença se mostra sozinha.
  useEffect(() => {
    if (!game) return;
    const id = window.setTimeout(() => setCut(CUT_START), 450);
    return () => window.clearTimeout(id);
  }, [game]);

  return (
    <div
      className="ls-scene ls-compare"
      data-dragging={dragging ? "" : undefined}
      style={{ "--ls-cut": `${cut}%`, "--ls-photo": `url("${COMFORT_THUMB}")` } as CSSProperties}
    >
      {game && (
        <>
          <img src={game.low} alt="" draggable={false} className="ls-low" />
          <div className="ls-ultra">
            <img src={game.photo} alt="" crossOrigin="anonymous" draggable={false} />
            <Motes />
          </div>
          <span className="ls-side ls-side-low" data-hidden={cut < 46 ? "" : undefined}>
            <b>Sem Comfort</b> no Baixo
          </span>
          <span className="ls-side ls-side-ultra" data-hidden={cut > 84 ? "" : undefined}>
            <b>Com Comfort</b> no Ultra
          </span>
          <span className="ls-cut" aria-hidden="true">
            <span>
              <ChevronsLeftRight className="size-5" />
            </span>
          </span>
          <input
            type="range"
            min={CUT_MIN}
            max={CUT_MAX}
            value={Math.min(CUT_MAX, Math.max(CUT_MIN, Math.round(cut)))}
            aria-label="Arraste pra comparar sem e com o Comfort"
            aria-valuetext={`${Math.round(100 - cut)}% da tela com o Comfort`}
            onPointerDown={() => setDragging(true)}
            onPointerUp={() => setDragging(false)}
            onPointerCancel={() => setDragging(false)}
            onChange={(event) => setCut(Number(event.target.value))}
            style={{ left: `${CUT_MIN}%`, width: `${CUT_MAX - CUT_MIN}%` }}
          />
          <span className="ls-note">
            {game.name ? `${game.name} · imagem ilustrativa` : "Imagem ilustrativa"}
          </span>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Mobile                                                               */
/* ------------------------------------------------------------------ */

const HANDS_PHOTO = "/images/mobile-hands-cinematic.webp";
/** Captura do jogo na RAWG; sem internet, a arte que já mora no projeto. */
const PHONE_GAME =
  "https://media.rawg.io/media/screenshots/fd6/fd66df70879dd582c5b4c47fa5a30a82.jpeg";
const PHONE_BACKUP = "/images/comfort-clarity.webp";

/** A tela do celular na foto das mãos (1672 x 941). */
const SCREEN = { x: 881, y: 281, width: 614, height: 297 };
/** Contorno dos dois polegares: o jogo passa por baixo deles. */
const THUMBS =
  "M872 559C874.2 556.3 880.1 547.9 883.7 541.8 887.2 535.8 889.9 529 893.7 522.8 897.5 516.7 901.3 510 906.3 504.9 911.4 499.8 918.6 497 924 492 929.5 487 934.5 480.9 939 475 943.5 469.2 947.3 463 951 456.8 954.7 450.6 958.7 444.6 961.1 437.9 963.6 431.2 965.8 423.7 965.8 416.6 965.7 409.5 964.6 401.1 960.9 395.4 957.3 389.8 950.1 384.1 943.8 382.6 937.5 381 929.5 383.1 923.2 386.1 916.9 389 911.6 395.5 906 400.5 900.4 405.5 895 410.9 889.4 415.9 883.7 420.9 875.1 428.1 872.2 430.5H840V559ZM1505 418C1501.9 417.4 1493 415.2 1487.4 411.7 1481.8 408.2 1476.5 402.3 1471.1 397.6 1465.6 392.9 1460.7 386.9 1454.7 383.5 1448.8 380 1441.5 376.2 1435.4 377 1429.3 377.8 1422 383.2 1418.1 388.4 1414.2 393.6 1412.4 401.4 1412 408.1 1411.6 414.8 1413.7 422.2 1415.9 428.7 1418.2 435.2 1422.1 441 1425.5 447 1428.8 453 1432.2 459 1436.2 464.7 1440.2 470.5 1444.6 476.5 1449.6 481.4 1454.7 486.3 1461 490 1466.4 494.1 1471.8 498.2 1477.7 501 1482 505.9 1486.3 510.9 1488.6 518.2 1492.4 523.9 1496.1 529.5 1502.7 537.1 1504.8 539.8H1540V418Z";
/** Botões em volta do polegar direito; o dedo cobre dois deles. */
const PHONE_BUTTONS = [
  { label: "Y", x: 1421, y: 403 },
  { label: "X", x: 1384, y: 440 },
  { label: "B", x: 1458, y: 440 },
  { label: "A", x: 1421, y: 477 },
];

export function usePhoneGame(): string | null {
  const [game, setGame] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    const image = new window.Image();
    image.onload = () => alive && setGame(image.src);
    image.onerror = () => alive && setGame(assetUrl(PHONE_BACKUP));
    image.src = PHONE_GAME;
    return () => {
      alive = false;
    };
  }, []);
  return game;
}

function PhoneScreen({ game }: { game: string | null }) {
  return (
    <svg viewBox="0 0 1672 941" aria-hidden="true" className="ls-phone">
      <defs>
        <mask id="ls-phone-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="1672" height="941">
          <rect {...SCREEN} rx="37" fill="#fff" />
          <path d={THUMBS} fill="#000" />
        </mask>
        <filter id="ls-thumb-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <linearGradient id="ls-glass" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.1" />
          <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g mask="url(#ls-phone-mask)">
        <rect {...SCREEN} fill="#07060c" />
        <g className="ls-phone-game">
          {game && <image href={game} {...SCREEN} preserveAspectRatio="xMidYMid slice" />}
          <g className="ls-touch">
            <circle cx="941" cy="418" r="52" />
            <circle cx="947" cy="410" r="25" className="ls-touch-on" />
            {PHONE_BUTTONS.map(({ label, x, y }) => (
              <g key={label}>
                <circle
                  cx={x}
                  cy={y}
                  r="17"
                  className={label === "Y" ? "ls-touch-on" : undefined}
                />
                <text x={x} y={y + 5.5}>
                  {label}
                </text>
              </g>
            ))}
            <rect x="912" y="296" width="50" height="19" rx="9.5" />
            <text x="937" y="310">
              LB
            </text>
            <rect x="1414" y="296" width="50" height="19" rx="9.5" />
            <text x="1439" y="310">
              RB
            </text>
          </g>
          <path
            d={THUMBS}
            transform="translate(3 6)"
            filter="url(#ls-thumb-shadow)"
            className="ls-thumb-shadow"
          />
        </g>
        <rect {...SCREEN} fill="url(#ls-glass)" />
      </g>
    </svg>
  );
}

export function MobileScene() {
  const photo = assetUrl(HANDS_PHOTO);
  const game = usePhoneGame();
  const [onPhone, setOnPhone] = useState(false);
  const touchedRef = useRef(false);

  // O jogo passa pro celular sozinho uma vez; depois é a pessoa que manda.
  useEffect(() => {
    if (!game) return;
    const id = window.setTimeout(() => {
      if (!touchedRef.current) setOnPhone(true);
    }, 1400);
    return () => window.clearTimeout(id);
  }, [game]);

  return (
    <div className="ls-scene ls-hands" data-on-phone={onPhone ? "" : undefined}>
      <div className="ls-hands-photo">
        <img src={photo} alt="" draggable={false} />
        <span className="ls-monitor" aria-hidden="true">
          {game && <img src={game} alt="" draggable={false} />}
          <span>
            <Smartphone className="size-4" /> Continuando no celular
          </span>
        </span>
        <PhoneScreen game={game} />
        {game && (
          <span aria-hidden="true" className="ls-picture">
            <img src={game} alt="" draggable={false} />
          </span>
        )}
        <button
          type="button"
          onClick={() => {
            touchedRef.current = true;
            setOnPhone((on) => !on);
          }}
          className="ls-swap"
        >
          {onPhone ? (
            <Monitor className="size-4" aria-hidden="true" />
          ) : (
            <Smartphone className="size-4" aria-hidden="true" />
          )}
          {onPhone ? "Voltar pro PC" : "Passar pro celular"}
        </button>
      </div>
      <span className="ls-note">
        {game === PHONE_GAME ? "The Last of Us · imagem ilustrativa" : "Imagem ilustrativa"}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Licença                                                              */
/* ------------------------------------------------------------------ */

export function GiftScene({ image, from, to }: { image: string; from: string; to: string }) {
  const name = to.trim() || "quem joga junto";
  return (
    <div className="ls-scene ls-gift">
      {Array.from({ length: 14 }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="ls-confetti"
          style={
            {
              "--ls-x": `${38 + ((i * 37) % 60)}%`,
              "--ls-y": `${6 + ((i * 53) % 72)}%`,
              "--ls-turn": `${(i * 47) % 180}deg`,
              "--ls-late": `${(i % 7) * -0.9}s`,
            } as CSSProperties
          }
          data-gold={i % 2 ? "" : undefined}
        />
      ))}
      <div className="ls-gift-card">
        <img src={assetUrl(image)} alt="" draggable={false} />
        <span className="ls-gift-tag">
          <span className="ls-gift-from">De {from}, para</span>
          <span className={cn("ls-gift-name", name.length > 13 && "ls-gift-name-long")}>
            {name}
          </span>
        </span>
      </div>
    </div>
  );
}

/** Produto sem demonstração: só a arte dele. */
export function ArtScene({ image }: { image: string }) {
  return (
    <div className="ls-scene ls-art">
      <img src={assetUrl(image)} alt="" draggable={false} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Comprou: papel picado                                                */
/* ------------------------------------------------------------------ */

export function Celebration({ onDone }: { onDone: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
    const colors = ["#f5c518", "#a36aff", "#ffffff", "#69dba4", "#7c3aed"];
    const pieces = Array.from({ length: 150 }, (_, i) => {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      const speed = 380 + Math.random() * 620;
      return {
        x: canvas.width * 0.24,
        y: canvas.height * 0.62,
        vx: Math.cos(angle) * speed + 160,
        vy: Math.sin(angle) * speed,
        turn: Math.random() * 6,
        spin: (Math.random() - 0.5) * 14,
        color: colors[i % colors.length] ?? "#ffffff",
      };
    });
    const start = performance.now();
    let previous = start;
    let frame = requestAnimationFrame(function draw(now: number) {
      const step = Math.min(40, now - previous) / 1000;
      previous = now;
      const age = (now - start) / 2200;
      context.clearRect(0, 0, canvas.width, canvas.height);
      if (age >= 1) {
        doneRef.current();
        return;
      }
      context.globalAlpha = Math.min(1, (1 - age) * 2.4);
      for (const piece of pieces) {
        piece.vy += 900 * step;
        piece.vx *= 1 - 0.9 * step;
        piece.x += piece.vx * step;
        piece.y += piece.vy * step;
        piece.turn += piece.spin * step;
        context.save();
        context.translate(piece.x, piece.y);
        context.rotate(piece.turn);
        context.fillStyle = piece.color;
        context.fillRect(-6, -3 * Math.abs(Math.cos(piece.turn)) - 1, 12, 7);
        context.restore();
      }
      frame = requestAnimationFrame(draw);
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  return <canvas ref={canvasRef} aria-hidden="true" className="ls-celebration" />;
}
