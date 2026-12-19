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

const accents = ["#f5c518", "#a36aff", "#69dba4", "#e9c878"];

const products = [
  {
    id: "expansoes",
    title: "Expansões",
    description: "Stars Pack e Expand: 22.309 jogos a mais na sua biblioteca.",
    priceLabel: "Uma vez só",
    price: "R$ 129,90",
    image: "/images/store-expansions.png",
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
    image: "/images/store-comfort.png",
    priceClass: "text-primary",
    buttonClass: "bg-primary text-primary-foreground",
  },
  {
    id: "mobile",
    title: "Mobile",
    description: "O sistema do Vyron Launcher no seu celular Android.",
    priceLabel: "Uma vez só",
    price: "R$ 49,90",
    image: "/images/store-mobile.png",
    priceClass: "text-foreground",
    buttonClass: "bg-foreground text-background",
  },
  {
    id: "licenca",
    title: "Licença Adicional",
    description: "Uma licença do Vyron para presentear um amigo ou alguém da família.",
    priceLabel: "Cada uma",
    price: "R$ 69,90",
    image: "/images/store-gift.png",
    priceClass: "text-foreground",
    buttonClass: "bg-foreground text-background",
  },
];

function LojaPage() {
  return (
    <div className="px-5 py-6 sm:px-8">
      <header className="mb-6 flex items-center gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary"><ShoppingBag className="size-6" /></span>
        <div><h1 className="text-3xl font-bold tracking-tight">Loja Vyron</h1><p className="mt-1 text-sm text-muted-foreground">Expanda sua experiência e descubra novas formas de jogar.</p></div>
      </header>
      <div className="grid gap-5 xl:grid-cols-2">
        {products.map((p, i) => (
          <article
            key={p.id}
            style={{ animationDelay: `${i * 70}ms`, "--shop-accent": accents[i] } as CSSProperties}
            className="rise-in group relative isolate flex min-h-[360px] sm:min-h-[400px] overflow-hidden rounded-3xl border border-white/10 bg-card/40 transition-[border-color,box-shadow] duration-300 hover:border-[var(--shop-accent)] focus-within:border-[var(--shop-accent)] hover:shadow-[0_0_24px_color-mix(in_srgb,var(--shop-accent)_18%,transparent)] motion-reduce:animate-none"
          >
            <Image
              src={p.image}
              alt=""
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover object-right brightness-100 transition-[transform,filter] duration-700 ease-out group-hover:scale-[1.06] group-hover:brightness-110 motion-reduce:transform-none motion-reduce:transition-none"
            />
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(5,5,9,.96)_0%,rgba(5,5,9,.78)_30%,rgba(5,5,9,.28)_65%,transparent_100%)]" />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/10" />
            <div className="relative z-10 flex w-full max-w-sm flex-col justify-between gap-12 p-6 sm:p-8">
              <div>
                <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-balance">{p.title}</h2>
                <p className="mt-3 max-w-[280px] text-sm leading-relaxed text-foreground/90">{p.description}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{p.priceLabel}</p>
                <p className="text-3xl sm:text-4xl font-black tracking-tight tabular-nums" style={{ color: accents[i] }}>{p.price}</p>
              </div>
            </div>
            <button
              type="button"
              aria-label={`Comprar ${p.title}`}
              style={{ backgroundColor: accents[i], color: "#111019" }}
              className={cn(
                "absolute right-6 bottom-6 z-10 flex size-12 items-center justify-center rounded-full transition-[box-shadow,filter] duration-300 group-hover:shadow-[0_0_20px_var(--shop-accent)] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4",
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
