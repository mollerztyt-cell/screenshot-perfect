import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/loja")({
  component: LojaPage,
  head: () =>
    pageHead("Loja", "Conheça Expansões, Comfort, Mobile e licenças adicionais do Vyron."),
});

import Image from "@/components/arena/image";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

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
    <div className="p-3">
      <h1 className="sr-only">Loja</h1>
      <div className="grid gap-3 lg:grid-cols-2">
        {products.map((p, i) => (
          <article
            key={p.id}
            style={{ animationDelay: `${i * 80}ms` }}
            className="rise-in group relative flex min-h-[480px] overflow-hidden rounded-3xl border-2 border-transparent bg-card/40 transition hover:border-primary"
          >
            <Image
              src={p.image}
              alt=""
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover object-right transition duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-background via-background/70 to-transparent" />
            <div className="relative z-10 flex max-w-sm flex-col justify-between p-8">
              <div>
                <h2 className="text-5xl font-black tracking-tight text-balance">{p.title}</h2>
                <p className="mt-4 leading-relaxed text-foreground">{p.description}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{p.priceLabel}</p>
                <p className={cn("text-5xl font-black tracking-tight", p.priceClass)}>{p.price}</p>
              </div>
            </div>
            <button
              type="button"
              aria-label={`Comprar ${p.title}`}
              className={cn(
                "absolute right-6 bottom-6 z-10 flex size-12 items-center justify-center rounded-full transition group-hover:scale-110",
                p.buttonClass,
              )}
            >
              <ArrowRight className="size-5" aria-hidden="true" />
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}
