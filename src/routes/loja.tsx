import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/loja")({
  component: LojaPage,
  head: () =>
    pageHead("Loja", "Conheça Expansões, Comfort, Mobile e licenças adicionais do Vyron."),
});

import type { CSSProperties } from "react";
import Image from "@/components/arena/image";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";

const accents = ["#f5c518", "#a36aff", "#69dba4", "#faf9ff"];

const products = [
  {
    id: "expansoes",
    title: "Expansões",
    description: "Stars Pack e Expand: 22.309 jogos a mais na sua biblioteca.",
    priceLabel: "Uma vez só",
    price: "R$ 129,90",
    image: "/images/vyron-expansions.webp",
    priceClass: "text-[#f5c518]",
    buttonClass: "bg-[#f5c518] text-background",
  },
  {
    id: "comfort",
    title: "Comfort",
    description:
      "Gráficos de PC nos seus jogos, suas lojas de PC no mesmo lugar e prioridade no suporte.",
    priceLabel: "Uma vez só",
    price: "R$ 49,90",
    image: "/images/vyron-comfort.webp",
    priceClass: "text-primary",
    buttonClass: "bg-primary text-primary-foreground",
  },
  {
    id: "mobile",
    title: "Mobile",
    description: "Jogue no Android por transmissão do seu PC com o Vyron Launcher.",
    priceLabel: "Uma vez só",
    price: "R$ 49,90",
    image: "/images/vyron-mobile.webp",
    priceClass: "text-foreground",
    buttonClass: "bg-foreground text-background",
  },
  {
    id: "licenca",
    title: "Licença Adicional",
    description: "Uma licença do Vyron para presentear um amigo ou alguém da família.",
    priceLabel: "Cada uma",
    price: "R$ 69,90",
    image: "/images/vyron-gift-card.webp",
    priceClass: "text-foreground",
    buttonClass: "bg-foreground text-background",
  },
];

// Positions use the 758 × 468 coordinate system of the phone artwork.
const floatingCovers = [
  { id: 2050650, x: 322, y: 98, angle: -12, width: 104 },
  { id: 271590, x: 247, y: 229, angle: -13, width: 120 },
  { id: 1174180, x: 674, y: 168, angle: 21, width: 112 },
  { id: 1593500, x: 615, y: 344, angle: 22, width: 126 },
];

function MobileArtwork({ src }: { src: string }) {
  return (
    <div aria-hidden="true" className="absolute inset-0 p-[clamp(10px,1.5dvh,20px)]">
      <svg viewBox="0 0 758 468" preserveAspectRatio="xMaxYMid meet" className="size-full">
        <image href={src} width="758" height="468" />
        {floatingCovers.map(({ id, x, y, angle, width }) => (
          <g key={id} transform={`translate(${x} ${y}) rotate(${angle})`}>
            <rect x={-width / 2 - 3} y={-width * .75 - 3} width={width + 6} height={width * 1.5 + 6}
              rx="9" fill="#160b29" stroke="#c36aff" strokeWidth="2" />
            <image href={`/images/mobile/${id}.jpg`} x={-width / 2} y={-width * .75}
              width={width} height={width * 1.5} />
          </g>
        ))}
        <g transform="matrix(1 .21 -.34 .97 379 146)">
          <rect width="177" height="226" rx="10" fill="#100a19" />
          {[1091500, 1245620, 814380].map((id, index) => (
            <image key={id} href={`/images/mobile/${id}.jpg`} x="5" y={5 + index * 73}
              width="167" height="68" />
          ))}
        </g>
      </svg>
      <div className="absolute inset-0 bg-gradient-to-r from-black via-black/10 to-transparent" />
    </div>
  );
}

function LojaPage() {
  return (
    <div className="mx-auto max-w-[clamp(1400px,calc(158dvh-140px),2100px)] px-4 py-4 sm:px-6">
      <header className="mb-4 flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary"><ShoppingBag className="size-6" /></span>
        <div><h1 className="text-2xl font-bold tracking-tight">Loja Vyron</h1><p className="mt-1 text-sm text-muted-foreground">Expanda sua experiência e descubra novas formas de jogar.</p></div>
      </header>
      <div className="grid gap-4 lg:grid-cols-2">
        {products.map((p, i) => (
          <article
            key={p.id}
            style={{ animationDelay: `${i * 70}ms`, "--shop-accent": accents[i] } as CSSProperties}
            className="rise-in group relative isolate flex min-h-[250px] w-full sm:min-h-[300px] lg:min-h-[clamp(240px,calc(50dvh-64px),38vw)] overflow-hidden rounded-3xl border border-white/10 bg-black transition-[border-color,box-shadow] duration-300 hover:border-[var(--shop-accent)] focus-within:border-[var(--shop-accent)] hover:shadow-[0_0_24px_color-mix(in_srgb,var(--shop-accent)_18%,transparent)] motion-reduce:animate-none"
          >
            {p.id === "licenca" ? (
              <div className="absolute inset-y-0 right-0 w-[64%] bg-[radial-gradient(ellipse_at_center,#44216d88,transparent_70%)]">
                <Image src={p.image} alt="" fill className="object-contain" />
              </div>
            ) : p.id === "mobile" ? (
              <MobileArtwork src={p.image} />
            ) : (
              <>
                <Image src={p.image} alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-contain object-right transition-[filter] duration-300 group-hover:brightness-110 motion-reduce:transition-none" />
                <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,black_0%,rgba(0,0,0,.83)_30%,transparent_68%)]" />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
              </>
            )}
            <div className={cn("relative z-10 flex flex-col justify-between gap-4 py-4 pl-4 xl:py-5 xl:pl-5", p.id === "licenca" ? "w-[44%] sm:w-[40%]" : "w-[58%]")}>
              <div>
                <h2 className="text-[clamp(1.25rem,1.65vw,1.75rem)] font-extrabold tracking-tight text-balance">{p.id === "licenca" ? <span className="block max-w-min text-[clamp(1.3rem,2.3vw,3rem)] leading-none">{p.title}</span> : p.title}</h2>
                <p className="mt-2 max-w-[220px] text-[13px] leading-snug text-white [text-shadow:0_1px_4px_black]">{p.description}</p>
              </div>
              <div>
                <p className="text-xs text-white/85">{p.priceLabel}</p>
                <p className="text-[clamp(1.25rem,1.65vw,1.75rem)] font-extrabold tracking-tight whitespace-nowrap tabular-nums" style={{ color: accents[i] }}>{p.price}</p>
              </div>
            </div>
            <button
              type="button"
              aria-label={`Comprar ${p.title}`}
              style={{ backgroundColor: accents[i], color: "#111019" }}
              className={cn(
                "absolute right-4 bottom-4 z-10 flex size-10 items-center justify-center rounded-full transition-[box-shadow,filter] duration-300 group-hover:shadow-[0_0_20px_var(--shop-accent)] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4",
                p.buttonClass,
              )}
            >
              <ArrowRight className="size-5 transition-transform duration-300 group-hover:translate-x-0.5 motion-reduce:transform-none" aria-hidden="true" />
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}
