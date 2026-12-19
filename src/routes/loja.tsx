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

const pcGames = [271590,1091500,1174180,1245620,1593500,1888930,292030,1716740,1085660];
function StoreArtwork({ id, image }: { id: string; image: string }) {
  if (id === "expansoes") return <div aria-hidden="true" className="absolute inset-0 overflow-hidden"><div className="absolute -right-8 -top-20 grid w-[65%] grid-cols-3 gap-3 rotate-[-12deg] transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none">{pcGames.map(app => <img key={app} src={`https://cdn.cloudflare.steamstatic.com/steam/apps/${app}/library_600x900.jpg`} alt="" className="aspect-[2/3] w-full rounded-lg object-cover shadow-xl shadow-black/60" loading="lazy" />)}</div></div>;
  if (id === "mobile") return <div aria-hidden="true" className="absolute inset-0 overflow-hidden bg-[radial-gradient(ellipse_at_80%_50%,#174c35,transparent_65%)]"><div className="absolute right-[8%] top-[7%] h-20 w-32 rounded-t-full bg-[#83df9c] shadow-[0_0_45px_#52d98255]"><span className="absolute -top-4 left-5 h-8 w-2 -rotate-30 rounded-full bg-[#83df9c]"/><span className="absolute -top-4 right-5 h-8 w-2 rotate-30 rounded-full bg-[#83df9c]"/><span className="absolute left-8 top-9 size-2 rounded-full bg-black"/><span className="absolute right-8 top-9 size-2 rounded-full bg-black"/></div><div className="absolute right-[12%] top-[23%] w-[34%] rotate-[-9deg] rounded-[2rem] border-4 border-[#63547d] bg-[#100c1c] p-3 shadow-2xl transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none"><div className="mx-auto mb-3 h-1 w-12 rounded-full bg-white/30"/><div className="mb-3 text-center text-lg font-black tracking-widest text-white">VYRON</div><div className="grid grid-cols-2 gap-2">{[...pcGames.slice(3,9)].map(app=><img key={app} alt="" src={`https://cdn.cloudflare.steamstatic.com/steam/apps/${app}/library_600x900.jpg`} className="aspect-[2/3] w-full rounded-md object-cover" loading="lazy"/>)}</div></div></div>;
  if (id === "licenca") return <div aria-hidden="true" className="absolute inset-0 overflow-hidden bg-[radial-gradient(ellipse_at_80%_50%,#49247c,transparent_70%)]"><div className="absolute right-[5%] top-[25%] flex aspect-[1.65] w-[56%] -rotate-12 flex-col justify-between overflow-hidden rounded-2xl border border-purple-300/60 bg-gradient-to-br from-[#21113e] via-[#7040c5] to-[#28184f] p-6 shadow-[0_20px_60px_#0009] transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none"><span className="text-xl font-black tracking-[.2em] text-white">VYRON</span><span className="text-xl font-bold leading-tight text-white">Licença<br/>presente</span><div className="absolute inset-y-0 right-[24%] w-[12%] bg-gradient-to-r from-[#a66a12] via-[#ffe5a0] to-[#c58b27]"/><div className="absolute inset-x-0 top-[30%] h-[14%] bg-gradient-to-b from-[#a66a12] via-[#ffe5a0] to-[#c58b27]"/><div className="absolute right-[19%] top-[22%] flex items-center"><span className="h-10 w-12 rotate-12 rounded-[70%_40%_40%_70%] border-[9px] border-[#f3ca72]"/><span className="h-10 w-12 -rotate-12 rounded-[40%_70%_70%_40%] border-[9px] border-[#f3ca72]"/></div></div></div>;
  return <Image src={image} alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover object-right transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none" />;
}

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
            <StoreArtwork id={p.id} image={p.image} />
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(5,5,9,.96)_0%,rgba(5,5,9,.82)_28%,rgba(5,5,9,.12)_58%,transparent_100%)]" />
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
