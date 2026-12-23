"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Check, X } from "lucide-react";
import { useComfortCompareImages } from "@/lib/comfort-compare-image";
import { COMFORT_PRICE } from "@/lib/comfort";

export const COMFORT_CHECKLIST = [
  "Imagem do Médio ao Ultra, ou do seu jeito, em cada emulador",
  "Steam, Epic, EA, Ubisoft, Battle.net e Xbox no launcher",
  "Salas de Multiplayer pros amigos jogarem no seu PC",
  "Capa própria e foto animada no perfil",
  "Troca de PC grátis todo mês",
  "Atendimento e pedidos de jogo na frente",
];

/** Comparação visual Sem o Comfort × Ultra; divisória travada no meio, não mexe. */
export function ComfortCompareHeader() {
  const images = useComfortCompareImages();
  return (
    <div
      className="pointer-events-none relative isolate aspect-video overflow-hidden bg-[#100c1d] select-none"
      aria-label="Comparação sem o Comfort e em Ultra"
    >
      {images && (
        <>
          <img src={images.with} alt="Jogo em qualidade Ultra com o Vyron Comfort" className="absolute inset-0 size-full object-cover object-center" draggable={false} />
          <div aria-hidden="true" className="absolute inset-0 overflow-hidden" style={{ clipPath: "inset(0 50% 0 0)" }}>
            <img src={images.without} alt="" className="absolute inset-0 size-full object-cover object-center" draggable={false} />
          </div>
        </>
      )}
      <span className="absolute top-3 left-3 z-20 rounded-lg bg-black/70 px-2.5 py-1.5 text-[11px] font-semibold whitespace-nowrap text-white/85">Imagem ilustrativa</span>
      <span className="absolute bottom-3 left-3 z-20 rounded-lg bg-black/80 px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-white">Sem o Comfort</span>
      <span className="absolute right-3 bottom-3 z-20 rounded-lg bg-[#19112e]/90 px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-violet-200">Ultra</span>
      <div aria-hidden="true" className="absolute inset-y-0 left-1/2 z-10 w-px -translate-x-1/2 bg-white/90 shadow-[0_0_8px_rgb(0_0_0/0.4)]" />
    </div>
  );
}

export function ComfortUpsellModal({
  title,
  description,
  header,
  hideItem,
  onClose,
}: {
  title: string;
  description: string;
  header: ReactNode;
  /** Benefício que o título já contou: sai da lista pra não repetir. */
  hideItem?: string;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  // onClose costuma vir inline do pai (muda a cada render): guarda em ref
  // pra o efeito de foco/scroll rodar uma vez só, na abertura.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const dialog = dialogRef.current;
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab" || !dialog) return;
      // aria-modal sem prender o Tab deixa o foco vazar pra página atrás.
      const focusable = dialog.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      if (previouslyFocused?.isConnected) previouslyFocused.focus();
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 px-4 py-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className="relative w-full max-w-[560px] overflow-hidden rounded-3xl border border-white/10 bg-[#100f16] shadow-2xl outline-none"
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
          {hideItem && <p className="mt-5 text-sm font-bold text-white">O Comfort também libera:</p>}
          <ul className={`${hideItem ? "mt-3" : "mt-4"} space-y-2 text-sm text-white/90`}>
            {COMFORT_CHECKLIST.filter((item) => item !== hideItem).map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <Check className="mt-0.5 size-4 shrink-0 text-violet-300" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
            <p className="leading-tight">
              <span className="block text-xl font-extrabold text-white">{COMFORT_PRICE}</span>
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
