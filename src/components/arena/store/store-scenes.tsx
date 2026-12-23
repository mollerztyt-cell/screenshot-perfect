import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ChevronsLeftRight, Monitor, Smartphone } from "lucide-react";
import { assetUrl } from "@/lib/assets";
import { cn } from "@/lib/utils";

/**
 * As cenas da Loja: em vez de ler o que o produto faz, a pessoa mexe nele.
 * - Comfort: arrasta e vê a mesma rua no Baixo e no Ultra.
 * - Mobile: o jogo sai do PC e acende na tela do celular.
 * - Licença: escreve o nome e o cartão já fica pronto pra dar.
 */

/* ------------------------------------------------------------------ */
/* Comfort                                                              */
/* ------------------------------------------------------------------ */

const COMFORT_PHOTO = "/images/comfort-clarity.webp";
const CUT_MIN = 40;
const CUT_MAX = 97;
const CUT_START = 66;

/** A mesma foto em poucos pontos e sem suavizar: é assim que o Baixo aparece. */
function useLowQuality(src: string): string | null {
  const [low, setLow] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    const image = new window.Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 384;
      canvas.height = 216;
      const context = canvas.getContext("2d");
      if (!alive || !context) return;
      context.imageSmoothingEnabled = false;
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      try {
        setLow(canvas.toDataURL("image/png"));
      } catch {
        // Foto de outro endereço sem permissão: fica só o Ultra.
      }
    };
    image.src = src;
    return () => {
      alive = false;
    };
  }, [src]);
  return low;
}

/** Chuva só do lado do Ultra: a cena parada ganha vida. */
function Rain() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const drops = Array.from({ length: 110 }, () => ({
      x: Math.random(),
      y: Math.random(),
      size: 0.4 + Math.random() * 0.6,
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
      context.lineWidth = 1;
      for (const drop of drops) {
        drop.y += step * (1.1 + drop.size);
        drop.x -= step * 0.06;
        if (drop.y > 1.05) {
          drop.y = -0.05;
          drop.x = Math.random() * 1.1;
        }
        context.strokeStyle = `rgba(200, 216, 255, ${0.1 + drop.size * 0.16})`;
        context.beginPath();
        context.moveTo(drop.x * width, drop.y * height);
        context.lineTo(drop.x * width - 2, drop.y * height + 14 + drop.size * 16);
        context.stroke();
      }
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);
  return <canvas ref={canvasRef} className="ls-rain" />;
}

export function ComfortScene() {
  const photo = assetUrl(COMFORT_PHOTO);
  const low = useLowQuality(photo);
  const [cut, setCut] = useState(100);
  const [dragging, setDragging] = useState(false);

  // Abre no Baixo e o Ultra entra varrendo: a diferença se mostra sozinha.
  useEffect(() => {
    if (!low) return;
    const id = window.setTimeout(() => setCut(CUT_START), 450);
    return () => window.clearTimeout(id);
  }, [low]);

  return (
    <div
      className="ls-scene ls-compare"
      data-dragging={dragging ? "" : undefined}
      style={{ "--ls-cut": `${low ? cut : 0}%` } as CSSProperties}
    >
      {low && <img src={low} alt="" draggable={false} className="ls-low" />}
      <div className="ls-ultra">
        <img src={photo} alt="" draggable={false} />
        <Rain />
      </div>
      {low && (
        <>
          <span className="ls-side ls-side-low" data-hidden={cut < 58 ? "" : undefined}>
            <b>Sem Comfort</b> como era
          </span>
          <span className="ls-side ls-side-ultra" data-hidden={cut > 84 ? "" : undefined}>
            <b>Com Comfort</b> como você lembra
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
          <span className="ls-note">Imagem ilustrativa</span>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Mobile                                                               */
/* ------------------------------------------------------------------ */

const HANDS_PHOTO = "/images/mobile-hands-cinematic.webp";
/** A tela do celular na foto (1672 x 941), contornando os dois polegares. */
const PHONE_SCREEN =
  "M882 318Q882 281 920 281H1456Q1494 282 1494 320V418L1480 407 1467 392 1455 381 1441 376 1427 380 1416 391 1411 405 1413 420 1420 440 1430 458 1442 473 1454 487 1467 497 1479 504 1487 517 1495 530V540Q1492 577 1456 577H920Q888 575 884 546L886 533 894 517 901 502 917 492 932 477 946 460 960 440 966 423 967 410 964 397 954 386 940 380 926 382 916 390 905 402 892 415 882 422Z";

export function MobileScene() {
  const photo = assetUrl(HANDS_PHOTO);
  const [onPhone, setOnPhone] = useState(false);
  const touchedRef = useRef(false);

  // O jogo passa pro celular sozinho uma vez; depois é a pessoa que manda.
  useEffect(() => {
    const id = window.setTimeout(() => {
      if (!touchedRef.current) setOnPhone(true);
    }, 1400);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <div className="ls-scene ls-hands" data-on-phone={onPhone ? "" : undefined}>
      <div className="ls-hands-photo" style={{ "--ls-photo": `url("${photo}")` } as CSSProperties}>
        <img src={photo} alt="" draggable={false} />
        <span className="ls-monitor" aria-hidden="true">
          <Smartphone className="size-4" /> No celular
        </span>
        <svg viewBox="0 0 1672 941" aria-hidden="true" className="ls-phone-off">
          <path d={PHONE_SCREEN} fill="#07060c" />
        </svg>
        <span aria-hidden="true" className="ls-picture" />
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
      <span className="ls-note">Imagem ilustrativa</span>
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
