"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Check, X } from "lucide-react";
import { COMFORT_COMPARE_IMAGE } from "@/lib/comfort-compare-image";

export const COMFORT_CHECKLIST = [
  "Médio/Alto/Ultra/Personalizado em cada emulador",
  "Steam, Epic, EA, Ubisoft, Battle.net e Xbox no launcher",
  "Salas de Multiplayer pros amigos jogarem no seu PC",
  "Capa própria e foto animada no perfil",
  "Troca de PC grátis todo mês",
  "Atendimento e pedidos de jogo na frente",
];

/**
 * Mesma imagem do lado Ultra, desenhada num canvas pequeno e ampliada
 * sem suavização — pixelado/serrilhado, como rodar sem o Comfort.
 */
function PixelatedImage({ src }: { src: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const image = new Image();
    image.src = src;
    image.onload = () => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.imageSmoothingEnabled = true;
      ctx.filter = "blur(1.1px) saturate(0.9) contrast(0.97)";
      const targetRatio = canvas.width / canvas.height;
      const sourceRatio = image.naturalWidth / image.naturalHeight;
      let sw = image.naturalWidth;
      let sh = image.naturalHeight;
      if (sourceRatio > targetRatio) sw = sh * targetRatio;
      else sh = sw / targetRatio;
      const sx = (image.naturalWidth - sw) / 2;
      const sy = (image.naturalHeight - sh) / 2;
      ctx.drawImage(image, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    };
  }, [src]);

  return (
    <canvas
      ref={canvasRef}
      width={320}
      height={180}
      aria-hidden="true"
      className="absolute inset-0 size-full [image-rendering:pixelated]"
    />
  );
}

/** Comparação visual Sem o Comfort × Ultra; imagem travada, só a divisória move. */
export function ComfortCompareHeader() {
  const [comparePosition, setComparePosition] = useState(50);
  const move = (clientX: number, el: HTMLDivElement) => {
    const rect = el.getBoundingClientRect();
    setComparePosition(Math.min(92, Math.max(8, ((clientX - rect.left) / rect.width) * 100)));
  };
  return (
    <div
      className="relative isolate aspect-video touch-none overflow-hidden bg-[#100c1d] select-none"
      role="slider"
      tabIndex={0}
      aria-label="Divisão da comparação sem o Comfort e em Ultra"
      aria-valuemin={8}
      aria-valuemax={92}
      aria-valuenow={Math.round(comparePosition)}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") setComparePosition((p) => Math.max(8, p - 2));
        if (event.key === "ArrowRight") setComparePosition((p) => Math.min(92, p + 2));
      }}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        move(event.clientX, event.currentTarget);
      }}
      onPointerMove={(event) => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
        move(event.clientX, event.currentTarget);
      }}
    >
      <img src={COMFORT_COMPARE_IMAGE} alt="Jogo em qualidade Ultra com o Vyron Comfort" className="pointer-events-none absolute inset-0 size-full object-cover object-center" draggable={false} />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - comparePosition}% 0 0)` }}>
        <PixelatedImage src={COMFORT_COMPARE_IMAGE} />
      </div>
      <span className="pointer-events-none absolute bottom-3 left-3 z-20 rounded-lg bg-black/80 px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-white">Sem o Comfort</span>
      <span className="pointer-events-none absolute right-3 bottom-3 z-20 rounded-lg bg-[#19112e]/90 px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-violet-200">Ultra</span>
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 z-10 w-px -translate-x-1/2 cursor-ew-resize bg-white/90 shadow-[0_0_8px_rgb(0_0_0/0.4)]" style={{ left: `${comparePosition}%` }} />
    </div>
  );
}

export function ComfortUpsellModal({
  title,
  description,
  header,
  onClose,
}: {
  title: string;
  description: string;
  header: ReactNode;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 px-4 py-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
        className="relative w-full max-w-[560px] overflow-hidden rounded-3xl border border-white/10 bg-[#100f16] shadow-2xl"
      >
        <button
          type="button"
          aria-label="Fechar"
          onClick={onClose}
          className="absolute top-3 right-3 z-30 grid size-9 place-items-center rounded-full border border-white/15 bg-black/60 text-white/85 backdrop-blur transition hover:bg-black/80 hover:text-white"
        >
          <X className="size-5" aria-hidden="true" />
        </button>

        {header}

        <div className="px-6 py-5 sm:px-7 sm:py-6">
          <h2 className="text-[22px] leading-tight font-extrabold tracking-tight text-white sm:text-2xl">
            {title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
          <ul className="mt-4 space-y-2 text-sm text-white/90">
            {COMFORT_CHECKLIST.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <Check className="mt-0.5 size-4 shrink-0 text-violet-300" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
            <p className="leading-tight">
              <span className="block text-xl font-extrabold text-white">R$ 49,90</span>
              <span className="block text-xs text-muted-foreground">
                uma vez só, fica na licença
              </span>
            </p>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/15"
              >
                Agora não
              </button>
              <Link
                to="/loja"
                search={{ produto: "comfort" }}
                onClick={onClose}
                className="rounded-xl bg-gradient-to-r from-[#8b3dff] to-[#c13dff] px-4 py-2.5 text-sm font-bold text-white shadow-[0_10px_30px_rgb(139_61_255/0.4)] transition hover:brightness-110"
              >
                Ver o Vyron Comfort
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
