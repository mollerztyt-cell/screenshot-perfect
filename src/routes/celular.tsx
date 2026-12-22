import { createFileRoute, Link } from "@tanstack/react-router";
import type { MouseEvent } from "react";
import { ArrowRight, Play, CloudOff, Gamepad2, LockKeyhole, MonitorPlay, Save, Smartphone, Wifi, Zap } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import Image from "@/components/arena/image";
import { pageHead } from "@/lib/metadata";
import { MOBILE_HERO_IMAGE } from "@/lib/mobile-hero-image";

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
    title: "Baixe o Vyron Mobile",
    description: "No Android, leva 2 minutos.",
    icon: Smartphone,
  },
  {
    title: "Conexão pela sua rede",
    description: "Conecte-se pela rede. Prefira Wi-Fi de 5 GHz.",
    icon: Wifi,
  },
  {
    title: "Jogue do seu jeito",
    description: "Use a tela ou um controle Bluetooth.",
    icon: Gamepad2,
  },
];

function handleHeroParallax(event: MouseEvent<HTMLDivElement>) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const rect = event.currentTarget.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width - 0.5;
  const y = (event.clientY - rect.top) / rect.height - 0.5;
  event.currentTarget.style.setProperty("--vyron-parallax-x", x.toFixed(3));
  event.currentTarget.style.setProperty("--vyron-parallax-y", y.toFixed(3));
}

function CelularPage() {
  return (
    <section className="vyron-mobile-sale relative isolate overflow-hidden px-5 pt-5 pb-9 sm:px-8 sm:pt-6 lg:px-12 lg:pb-11">
      <div className="vyron-mobile-sale-toolbar relative z-20 mb-2 flex items-center">
        <Dialog>
          <DialogTrigger asChild>
            <button
              type="button"
              className="inline-flex shrink-0 items-center gap-2 rounded-full border border-white/10 bg-card/75 py-1 pr-3 pl-1 text-sm font-semibold text-foreground transition-colors hover:border-primary/50 hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-white shadow-sm shadow-primary/30">
                <Play className="ml-0.5 size-3.5 fill-current" strokeWidth={0} aria-hidden="true" />
              </span>
              <span>Tutorial</span>
              <span className="text-xs font-medium text-muted-foreground">em breve</span>
            </button>
          </DialogTrigger>
          <DialogContent className="w-[calc(100%-2rem)] max-w-[1040px] gap-4 rounded-3xl border-white/10 bg-[#0c0c0e] p-4 sm:p-6">
            <DialogTitle className="pr-8 text-xl font-bold">Como jogar no celular</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">O vídeo tutorial do Vyron ainda está sendo produzido.</DialogDescription>
            <div className="flex aspect-video max-h-[75dvh] w-full flex-col items-center justify-center gap-3 rounded-xl bg-white/5 p-6 text-center">
              <Smartphone className="size-10 text-primary" aria-hidden="true" />
              <p className="text-base font-bold">Tutorial em breve</p>
              <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
                Enquanto o vídeo não fica pronto: baixe o Vyron Mobile no Android, conecte pela
                mesma rede do PC (prefira Wi-Fi de 5 GHz) e jogue com a tela ou um controle
                Bluetooth.
              </p>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      <div className="vyron-mobile-sale-content">
        <div className="vyron-mobile-sale-hero relative isolate" onMouseMove={handleHeroParallax}>
          <div className="vyron-mobile-sale-copy relative z-10 flex flex-col items-start">
            <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/8 px-3 py-1.5 font-mono text-[11px] font-bold tracking-widest text-gold shadow-[0_0_24px_-8px] shadow-gold/40">
              <span className="size-1.5 rounded-full bg-gold" aria-hidden="true" />
              BETA · ANDROID
            </span>

            <h1 className="vyron-mobile-sale-title mt-6 font-bold tracking-tight">
              Seu PC inteiro{" "}
              <span className="vyron-mobile-sale-accent block">na palma da mão.</span>
            </h1>

            <p className="mt-5 max-w-[30rem] text-base leading-relaxed text-muted-foreground sm:text-lg">
              Jogue seus jogos de PC no Android, de qualquer lugar da casa, com os mesmos saves.
            </p>

            <div className="mt-7 flex w-full max-w-[17rem] flex-col items-start gap-2.5">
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
              <p className="inline-flex w-max max-w-none items-center gap-1.5 px-1 text-xs leading-relaxed whitespace-nowrap text-muted-foreground">
                <MonitorPlay className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                <span><strong className="font-semibold text-foreground">1080p · 60fps</strong> na sua rede, sem baixar os jogos no celular</span>
              </p>
              <p
                id="mobile-comfort-requirement"
                className="inline-flex max-w-full items-center gap-1.5 px-1 text-xs leading-relaxed text-muted-foreground"
              >
                <LockKeyhole className="size-3 shrink-0 opacity-70" aria-hidden="true" />
                <span>Precisa do <strong className="font-semibold text-foreground">Vyron Mobile</strong> e do <strong className="font-semibold text-foreground">Vyron Comfort</strong></span>
              </p>
            </div>
          </div>

          <div className="vyron-mobile-sale-art pointer-events-none" aria-hidden="true">
            <div className="vyron-mobile-sale-halo" />
            <div className="vyron-mobile-sale-parallax">
              <div className="vyron-mobile-sale-float">
                <div className="vyron-mobile-sale-stage">
                  <Image
                    src={MOBILE_HERO_IMAGE}
                    alt=""
                    fill
                    priority
                    sizes="(min-width: 1024px) 68vw, 100vw"
                    className="vyron-mobile-sale-photo object-cover object-right"
                  />
                  <div className="vyron-mobile-sale-touch">
                    <span className="vyron-mobile-sale-stick">
                      <span className="vyron-mobile-sale-stick-knob" />
                    </span>
                    <span className="vyron-mobile-sale-touch-buttons">
                      <span className="vyron-mobile-sale-touch-button vyron-mobile-sale-touch-button-top">△</span>
                      <span className="vyron-mobile-sale-touch-button vyron-mobile-sale-touch-button-left">□</span>
                      <span className="vyron-mobile-sale-touch-button vyron-mobile-sale-touch-button-right">○</span>
                      <span className="vyron-mobile-sale-touch-button vyron-mobile-sale-touch-button-bottom">✕</span>
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <div className="vyron-mobile-sale-art-fade" />
            <div className="vyron-mobile-sale-parallax vyron-mobile-sale-chips">
              <span className="vyron-mobile-sale-chip vyron-mobile-sale-chip-fps">
                <Zap aria-hidden="true" /> 60fps
              </span>
              <span className="vyron-mobile-sale-chip vyron-mobile-sale-chip-download">
                <CloudOff aria-hidden="true" /> sem baixar jogos
              </span>
              <span className="vyron-mobile-sale-chip vyron-mobile-sale-chip-save">
                <Save aria-hidden="true" /> mesmo save
              </span>
            </div>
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
                <div className="vyron-mobile-sale-icon flex size-12 shrink-0 items-center justify-center rounded-xl">
                  <Icon className="size-6" strokeWidth={1.8} aria-hidden="true" />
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
      </div>
    </section>
  );
}
