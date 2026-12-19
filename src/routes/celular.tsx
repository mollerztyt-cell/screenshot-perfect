import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type PointerEvent } from "react";
import { ArrowRight, Check, ChevronDown, Gamepad2, Monitor, Smartphone, Wifi } from "lucide-react";
import Image from "@/components/arena/image";
import { pageHead } from "@/lib/metadata";

export const Route = createFileRoute("/celular")({
  component: CelularPage,
  head: () =>
    pageHead(
      "Jogar no celular",
      "Leve os jogos do seu PC para o celular Android com o Vyron Mobile.",
    ),
});

const STEPS = [
  {
    title: "Instale o Vyron Mobile",
    description: "Baixe no Android e entre com a mesma conta utilizada no PC.",
    icon: Smartphone,
    check: "Já instalei o aplicativo",
  },
  {
    title: "Prepare sua conexão",
    description: "Deixe o PC ligado e os dois dispositivos na mesma rede. Prefira Wi-Fi 5 GHz.",
    icon: Wifi,
    check: "Minha rede está pronta",
  },
  {
    title: "Jogue do seu jeito",
    description: "Use os botões na tela ou conecte um controle Bluetooth compatível.",
    icon: Gamepad2,
    check: "Já escolhi como jogar",
  },
];

function moveHero(event: PointerEvent<HTMLDivElement>) {
  if (
    event.pointerType !== "mouse" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return;
  }
  const bounds = event.currentTarget.getBoundingClientRect();
  if (bounds.width === 0 || bounds.height === 0) return;
  const x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 14;
  const y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 10;
  event.currentTarget.style.setProperty("--mobile-parallax-x", `${x.toFixed(2)}px`);
  event.currentTarget.style.setProperty("--mobile-parallax-y", `${y.toFixed(2)}px`);
}

function resetHero(event: PointerEvent<HTMLDivElement>) {
  event.currentTarget.style.removeProperty("--mobile-parallax-x");
  event.currentTarget.style.removeProperty("--mobile-parallax-y");
}

function CelularPage() {
  const [completed, setCompleted] = useState<boolean[]>(() => STEPS.map(() => false));
  const done = completed.filter(Boolean).length;

  function toggleStep(index: number) {
    setCompleted((previous) =>
      previous.map((checked, stepIndex) => (index === stepIndex ? !checked : checked)),
    );
  }

  return (
    <section className="vyron-mobile relative isolate min-h-full overflow-hidden px-5 py-8 sm:px-8 lg:px-12">
      <div
        className="vyron-mobile-hero relative isolate"
        onPointerMove={moveHero}
        onPointerLeave={resetHero}
      >
        <div className="vyron-mobile-copy relative z-10 flex flex-col items-start gap-5">
          <span className="inline-flex items-center gap-2 rounded-full border border-gold/35 bg-gold/8 px-3 py-1 font-mono text-xs font-bold tracking-wider text-gold">
            <span className="size-1.5 rounded-full bg-gold" aria-hidden="true" />
            BETA · ANDROID
          </span>

          <h1 className="vyron-mobile-title font-bold tracking-tight">
            <span className="block">Seus jogos de PC.</span>
            <span className="vyron-mobile-accent block">Agora no seu celular.</span>
          </h1>

          <p className="max-w-md text-base leading-relaxed text-muted-foreground sm:text-lg">
            Seu PC roda o jogo e transmite para o celular. Continue com os mesmos jogos e saves,
            do sofá ou da cama.
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-4">
            <Link
              to="/loja"
              className="group inline-flex items-center gap-3 rounded-full bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/25 transition hover:bg-primary/90 hover:shadow-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              Quero jogar no celular
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transform-none" aria-hidden="true" />
            </Link>
            <p className="text-sm text-muted-foreground">
              Requer o <span className="font-semibold text-foreground">Vyron Comfort</span>
            </p>
          </div>
          <a
            href="#preparar-conexao"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-foreground focus-visible:rounded focus-visible:outline-2 focus-visible:outline-ring"
          >
            Como funciona
            <ChevronDown className="size-4" aria-hidden="true" />
          </a>
        </div>

        <div className="vyron-mobile-art pointer-events-none" aria-hidden="true">
          <div className="vyron-mobile-halo" />
          <div className="vyron-mobile-parallax">
            <div className="vyron-mobile-float">
              <Image
                src="/images/mobile-hands-tlou.png"
                alt=""
                fill
                priority
                sizes="(min-width: 1024px) 68vw, 100vw"
                className="vyron-mobile-image object-contain object-right"
              />
            </div>
          </div>
          <div className="vyron-mobile-art-fade" />
        </div>
      </div>

      <section id="preparar-conexao" aria-labelledby="prepare-heading" className="relative z-10 mt-3 scroll-mt-5 border-t border-border/80 pt-7 sm:pt-8">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="prepare-heading" className="text-xl font-semibold tracking-tight sm:text-2xl">
              Prepare sua conexão
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Marque as etapas conforme você se prepara para jogar.
            </p>
          </div>
          <div className="w-full max-w-44 sm:w-44">
            <div className="mb-2 flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-muted-foreground">Seu checklist</span>
              <span className="font-semibold tabular-nums text-foreground" aria-live="polite">
                {done} de {STEPS.length}
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="Etapas de preparação marcadas"
              aria-valuenow={done}
              aria-valuemin={0}
              aria-valuemax={STEPS.length}
              className="h-1.5 overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-500 motion-reduce:transition-none"
                style={{ width: `${(done / STEPS.length) * 100}%` }}
              />
            </div>
          </div>
        </div>

        <ol className="vyron-mobile-steps grid gap-3">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            const checked = completed[index];
            return (
              <li key={step.title} className="min-w-0">
                <label
                  className="vyron-mobile-step relative flex h-full cursor-pointer flex-col rounded-2xl border p-5 transition-colors"
                  data-completed={checked}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleStep(index)}
                    aria-label={step.check}
                    className="peer sr-only"
                  />
                  <span className="vyron-mobile-focus pointer-events-none absolute inset-0 rounded-2xl peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background" />
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div className="vyron-mobile-step-icon flex size-11 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-[#c2a2ff]">
                      <Icon className="size-5" aria-hidden="true" />
                    </div>
                    <span className="font-mono text-xs font-semibold tracking-widest text-muted-foreground">
                      PASSO {index + 1}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold tracking-tight">{step.title}</h3>
                  <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                  <div className="mt-4 flex items-center gap-2 border-t border-border/70 pt-3 text-xs font-medium text-muted-foreground">
                    <span
                      className="vyron-mobile-check flex size-5 shrink-0 items-center justify-center rounded-md border"
                      aria-hidden="true"
                    >
                      {checked && <Check className="size-3.5" />}
                    </span>
                    <span className={checked ? "text-foreground" : undefined}>{step.check}</span>
                  </div>
                </label>
              </li>
            );
          })}
        </ol>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/80 bg-card/25 px-4 py-3">
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <Monitor className="size-4 shrink-0 text-[#c2a2ff]" aria-hidden="true" />
            <span>
              {done === STEPS.length
                ? "Checklist concluído. Abra o Vyron Mobile para iniciar a conexão."
                : "Mantenha o PC ligado enquanto estiver jogando no celular."}
            </span>
          </div>
          {done > 0 && (
            <button
              type="button"
              onClick={() => setCompleted(STEPS.map(() => false))}
              className="rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              Limpar checklist
            </button>
          )}
        </div>
      </section>
    </section>
  );
}
