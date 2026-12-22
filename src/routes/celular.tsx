import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type MouseEvent } from "react";
import { ArrowRight, Check, Play, CloudOff, Gamepad2, Save, Smartphone, Wifi, Zap } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import Image from "@/components/arena/image";
import { pageHead } from "@/lib/metadata";
import { MOBILE_HERO_IMAGE } from "@/lib/mobile-hero-image";
import { useComfort } from "@/lib/comfort";
import {
  celularStoreProduct,
  formatPriceCents,
  mobileComfortCombo,
  mobileComfortSeparatePrice,
  priceToCents,
  shouldOfferMobileComfortCombo,
  storeProducts,
} from "@/lib/store-products";

// Sem vídeo ainda: o botão Tutorial fica escondido. Quando o vídeo existir,
// basta apontar o caminho aqui que o botão e a janela voltam sozinhos.
const TUTORIAL_VIDEO_SRC: string | null = null;

const mobilePrice = storeProducts.find((product) => product.id === "mobile")!.price;
const comfortPrice = storeProducts.find((product) => product.id === "comfort")!.price;

function useOwnedMobile(): boolean {
  const [owned, setOwned] = useState(false);
  useEffect(() => {
    const read = () => {
      try {
        setOwned(window.localStorage.getItem("vyron.owned.mobile") === "1");
      } catch {
        setOwned(false);
      }
    };
    read();
    // "storage" não dispara na própria aba: a compra simulada na Loja
    // avisa por este evento (mesmo nome usado em loja.tsx).
    window.addEventListener("vyron:owned-changed", read);
    window.addEventListener("storage", read);
    window.addEventListener("focus", read);
    return () => {
      window.removeEventListener("vyron:owned-changed", read);
      window.removeEventListener("storage", read);
      window.removeEventListener("focus", read);
    };
  }, []);
  return owned;
}

// Simulação: QR e código são de exemplo, só pra mostrar como vai ser.
// O pareamento de verdade (QR/código gerados pelo app Windows) entra na
// fase do app; aqui nada conecta com celular nenhum.
function ExampleQrCode() {
  const size = 25;
  const modules: boolean[] = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const finder =
        (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7);
      if (finder) {
        const fx = x < 7 ? x : x - (size - 7);
        const fy = y < 7 ? y : y - (size - 7);
        modules.push(
          fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4),
        );
      } else {
        modules.push(((x * 31 + y * 17 + x * y * 7) % 11) < 5);
      }
    }
  }
  return (
    <svg
      viewBox={`-2 -2 ${size + 4} ${size + 4}`}
      role="img"
      aria-label="QR code de exemplo"
      className="size-48 rounded-xl bg-white p-0"
      shapeRendering="crispEdges"
    >
      <rect x="-2" y="-2" width={size + 4} height={size + 4} fill="#fff" />
      {modules.map((on, i) =>
        on ? (
          <rect key={i} x={i % size} y={Math.floor(i / size)} width="1" height="1" fill="#111" />
        ) : null,
      )}
    </svg>
  );
}

function RequirementItem({ name, price, owned }: { name: string; price: string; owned: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      {owned && <Check className="size-4 shrink-0 text-emerald-400" strokeWidth={3} aria-hidden="true" />}
      <span>
        <strong className="font-bold text-white">{name}</strong>{" "}
        <span className="text-muted-foreground">{owned ? "Você já tem" : price}</span>
      </span>
    </span>
  );
}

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
    title: "Conecte na mesma rede",
    description: "PC e celular na mesma rede. Wi-Fi de 5 GHz é o melhor.",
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
  const hasComfort = useComfort();
  const hasMobile = useOwnedMobile();
  const hasBoth = hasComfort && hasMobile;
  return (
    <section className="vyron-mobile-sale relative isolate overflow-hidden px-5 pt-5 pb-9 sm:px-8 sm:pt-6 lg:px-12 lg:pb-11">
      {TUTORIAL_VIDEO_SRC && (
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
            </button>
          </DialogTrigger>
          <DialogContent className="w-[calc(100%-2rem)] max-w-[1040px] gap-4 rounded-3xl border-white/10 bg-[#0c0c0e] p-4 sm:p-6">
            <DialogTitle className="pr-8 text-xl font-bold">Como jogar no celular</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">Veja como conectar seu celular ao Vyron.</DialogDescription>
            <video
              src={TUTORIAL_VIDEO_SRC}
              controls
              playsInline
              className="aspect-video max-h-[75dvh] w-full rounded-xl bg-black"
            />
          </DialogContent>
        </Dialog>
      </div>
      )}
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

            <div className="mt-7 flex w-full flex-col items-start gap-3">
              {hasBoth ? (
                <Dialog>
                  <DialogTrigger asChild>
                    <button
                      type="button"
                      aria-describedby="mobile-requirements"
                      className="vyron-mobile-sale-cta group inline-flex w-full max-w-[17rem] items-center justify-between gap-3 rounded-full py-2.5 pr-3 pl-6 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                    >
                      <span>Conectar meu celular</span>
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/12">
                        <Smartphone className="size-4" aria-hidden="true" />
                      </span>
                    </button>
                  </DialogTrigger>
                  <DialogContent className="w-[calc(100%-2rem)] max-w-sm rounded-3xl border-white/10 bg-[#0c0c0e] p-6">
                    <DialogTitle className="text-center text-xl font-bold">Conectar meu celular</DialogTitle>
                    <DialogDescription className="text-center text-sm text-muted-foreground">
                      Abra o Vyron Mobile no Android e aponte a câmera. QR e código de
                      exemplo: o pareamento de verdade entra com o app.
                    </DialogDescription>
                    <div className="flex flex-col items-center gap-4 pt-2">
                      <ExampleQrCode />
                      <p className="text-sm text-muted-foreground">
                        ou digite o código{" "}
                        <strong className="font-mono text-lg font-bold tracking-[0.2em] text-foreground">
                          482913
                        </strong>
                      </p>
                    </div>
                  </DialogContent>
                </Dialog>
              ) : (
                <Link
                  to="/loja"
                  search={{ produto: celularStoreProduct(hasMobile, hasComfort) ?? "mobile" }}
                  aria-describedby="mobile-requirements"
                  className="vyron-mobile-sale-cta group inline-flex w-full max-w-[17rem] items-center justify-between gap-3 rounded-full py-2.5 pr-3 pl-6 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  <span>Quero jogar no celular</span>
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/12">
                    <ArrowRight
                      className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 motion-reduce:transform-none"
                      aria-hidden="true"
                    />
                  </span>
                </Link>
              )}
              <div id="mobile-requirements" className="text-sm leading-relaxed text-muted-foreground">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <RequirementItem name="Vyron Mobile" price={mobilePrice} owned={hasMobile} />
                  <span aria-hidden="true">+</span>
                  <RequirementItem name="Vyron Comfort" price={comfortPrice} owned={hasComfort} />
                </p>
                {!hasBoth && (
                  <p className="mt-1">
                    {hasMobile || hasComfort ? (
                      <>
                        Falta:{" "}
                        <strong className="font-bold text-white">
                          {formatPriceCents(
                            (hasMobile ? 0 : priceToCents(mobilePrice)) +
                              (hasComfort ? 0 : priceToCents(comfortPrice)),
                          )}
                        </strong>
                      </>
                    ) : shouldOfferMobileComfortCombo(hasMobile, hasComfort) ? (
                      <>
                        Precisa dos dois. No combo:{" "}
                        <span className="line-through">{mobileComfortSeparatePrice()}</span>{" "}
                        <strong className="font-bold text-white">{mobileComfortCombo.price}</strong>
                      </>
                    ) : (
                      <>
                        Precisa dos dois:{" "}
                        <strong className="font-bold text-white">
                          {mobileComfortSeparatePrice()}
                        </strong>
                      </>
                    )}
                  </p>
                )}
              </div>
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
                <Zap aria-hidden="true" /> até 1080p · 60fps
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
