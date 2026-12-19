import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Gamepad2, LockKeyhole, Smartphone, Wifi } from "lucide-react";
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
    title: "Vyron Mobile no Android",
    description: "A experiência do seu PC na tela do celular.",
    icon: Smartphone,
  },
  {
    title: "Conexão pela sua rede",
    description: "Seu PC roda o jogo. Wi-Fi 5 GHz é recomendado.",
    icon: Wifi,
  },
  {
    title: "Jogue do seu jeito",
    description: "Controles na tela ou um controle Bluetooth compatível.",
    icon: Gamepad2,
  },
];

function CelularPage() {
  return (
    <section className="vyron-mobile-sale relative isolate min-h-full overflow-hidden px-5 py-9 sm:px-8 lg:px-12 lg:py-11">
      <div className="vyron-mobile-sale-hero relative isolate">
        <div className="vyron-mobile-sale-copy relative z-10 flex flex-col items-start">
          <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/8 px-3 py-1.5 font-mono text-[11px] font-bold tracking-widest text-gold shadow-[0_0_24px_-8px] shadow-gold/40">
            <span className="size-1.5 rounded-full bg-gold" aria-hidden="true" />
            BETA · ANDROID
          </span>

          <h1 className="vyron-mobile-sale-title mt-6 font-bold tracking-tight">
            Seu PC inteiro{" "}
            <span className="vyron-mobile-sale-accent block">na palma da mão.</span>
          </h1>

          <p className="mt-5 max-w-[28rem] text-base leading-relaxed text-muted-foreground sm:text-lg">
            Leve seus jogos de PC para o Android. O computador faz o trabalho pesado,
            enquanto você joga do sofá ou da cama, com os mesmos saves.
          </p>

          <div className="mt-7 flex w-full max-w-[17rem] flex-col items-start gap-2.5">
            <p
              id="mobile-comfort-requirement"
              className="vyron-mobile-sale-requirement inline-flex max-w-full items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium"
            >
              <LockKeyhole className="size-3.5 shrink-0 text-gold" aria-hidden="true" />
              <span className="text-gold/80">Requer <strong className="font-semibold text-gold">Vyron Comfort</strong></span>
            </p>
            <Link
              to="/loja"
              aria-describedby="mobile-comfort-requirement"
              className="vyron-mobile-sale-cta group inline-flex w-full items-center justify-between gap-3 rounded-full py-2.5 pr-3 pl-6 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <span>Quero jogar no celular</span>
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/12">
                <ArrowRight
                  className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 motion-reduce:transform-none"
                  aria-hidden="true"
                />
              </span>
            </Link>
          </div>
        </div>

        <div className="vyron-mobile-sale-art pointer-events-none" aria-hidden="true">
          <div className="vyron-mobile-sale-halo" />
          <div className="vyron-mobile-sale-float">
            <Image
              src="/images/mobile-hands-cinematic.webp"
              alt=""
              fill
              priority
              sizes="(min-width: 1024px) 68vw, 100vw"
              className="vyron-mobile-sale-photo object-contain object-right"
            />
          </div>
          <div className="vyron-mobile-sale-art-fade" />
        </div>
      </div>

      <ol
        aria-label="Como funciona o Vyron Mobile"
        className="vyron-mobile-sale-benefits relative z-10 grid gap-3 border-t border-border/70 pt-6"
      >
        {STEPS.map((step, index) => {
          const Icon = step.icon;
          return (
            <li key={step.title} className="vyron-mobile-sale-benefit flex min-w-0 items-start gap-4 rounded-2xl border p-5">
              <div className="vyron-mobile-sale-icon flex size-11 shrink-0 items-center justify-center rounded-xl">
                <Icon className="size-5" strokeWidth={1.8} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <span className="font-mono text-[10px] font-semibold tracking-widest text-gold">
                  PASSO {index + 1}
                </span>
                <h2 className="mt-1.5 text-base font-semibold tracking-tight">{step.title}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
