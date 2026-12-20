import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/loja")({
  validateSearch: (search: Record<string, unknown>): { produto?: "comfort" } =>
    search.produto === "comfort" ? { produto: "comfort" } : {},
  component: LojaPage,
  head: () =>
    pageHead("Loja", "Conheça Expansões, Comfort, Mobile e licenças adicionais do Vyron."),
});

import { useEffect, useState, type CSSProperties } from "react";
import Image from "@/components/arena/image";
import { ArrowLeft, ArrowRight, ChevronsLeftRight, Gamepad2, Headphones, Monitor, ShoppingBag, Smartphone } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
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
  const { produto } = Route.useSearch();

  useEffect(() => {
    if (produto === "comfort") {
      document.querySelector<HTMLElement>('[data-scroll-restoration-id="vyron-main"]')?.scrollTo({ top: 0, behavior: "auto" });
    }
  }, [produto]);

  if (produto === "comfort") return <ComfortDetails />;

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
            {p.id === "comfort" ? (
              <Link
                to="/loja"
                search={{ produto: "comfort" }}
                aria-label="Ver detalhes do Vyron Comfort"
                className="absolute inset-0 z-20 rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-primary"
              >
                <span
                  aria-hidden="true"
                  style={{ backgroundColor: accents[i], color: "#111019" }}
                  className="absolute right-4 bottom-4 flex size-10 items-center justify-center rounded-full transition-[box-shadow,filter] duration-300 group-hover:shadow-[0_0_20px_var(--shop-accent)] group-hover:brightness-110"
                >
                  <ArrowRight className="size-5 transition-transform duration-300 group-hover:translate-x-0.5 motion-reduce:transform-none" />
                </span>
              </Link>
            ) : (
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
            )}
          </article>
        ))}
      </div>
    </div>
  );
}


const comfortProduct = products.find((product) => product.id === "comfort")!;

const comfortPlatforms = [
  { id: "steam", name: "Steam" },
  { id: "epic", name: "Epic Games" },
  { id: "ea", name: "EA" },
  { id: "ubisoft", name: "Ubisoft" },
  { id: "battle", name: "Battle.net" },
  { id: "xbox", name: "Xbox" },
];

const comfortBenefits = [
  { icon: Monitor, title: "Ajustes gráficos", description: "Explore os ajustes de qualidade dos emuladores na Vyron." },
  { icon: ShoppingBag, title: "Lojas de PC", description: "Encontre suas plataformas de PC em um único painel." },
  { icon: Smartphone, title: "Jogue no celular", description: "Conheça o Vyron Mobile para Android." },
  { icon: Gamepad2, title: "Controles e multiplayer", description: "Explore as áreas de controle e multiplayer do launcher." },
  { icon: Headphones, title: "Suporte prioritário", description: "Uma experiência com prioridade no atendimento." },
];

function ComfortActivation() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button type="button" className="inline-flex min-h-12 w-full max-w-sm items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-[#6937da] to-[#aa6afb] px-6 py-3.5 text-sm font-bold text-white shadow-[0_7px_26px_rgba(138,75,246,.28)] transition hover:brightness-110 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
          Ativar por {comfortProduct.price}
          <ArrowRight className="size-4" aria-hidden="true" />
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-md border-white/10 bg-[#100d19]">
        <DialogTitle>Ativação do Vyron Comfort</DialogTitle>
        <DialogDescription>{comfortProduct.price} · pagamento único.</DialogDescription>
        <p className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-muted-foreground">
          A finalização da compra ainda não está disponível. Nenhum pagamento será iniciado nesta etapa.
        </p>
      </DialogContent>
    </Dialog>
  );
}

function ComfortComparison() {
  const [position, setPosition] = useState(50);
  const image = "/images/comfort-clarity.webp";
  return (
    <section aria-labelledby="comfort-comparison-title" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="comfort-comparison-title" className="text-2xl font-bold tracking-tight sm:text-3xl">Compare a nitidez</h2>
          <p className="mt-1 text-sm text-muted-foreground">Arraste a divisão para comparar uma imagem suavizada com uma imagem nítida.</p>
        </div>
        <span className="rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-medium text-violet-200">Demonstração ilustrativa</span>
      </div>
      <div className="relative isolate aspect-[16/9] max-h-[710px] overflow-hidden rounded-2xl border border-white/10 bg-[#100c1d] focus-within:ring-2 focus-within:ring-primary sm:rounded-3xl">
        <Image src={image} alt="Cena original ilustrativa de uma rua costeira à noite" fill sizes="(min-width: 1440px) 1200px, 100vw" className="object-cover" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden" style={{ clipPath: "inset(0 " + (100 - position) + "% 0 0)" }}>
          <Image src={image} alt="" fill sizes="(min-width: 1440px) 1200px, 100vw" className="object-cover blur-[2.5px] saturate-[.8] contrast-[.9]" />
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-3 top-3 z-10 flex justify-between sm:inset-x-5 sm:top-5">
          <span className="rounded-lg bg-black/75 px-3 py-2 text-xs font-semibold text-white">Imagem suavizada</span>
          <span className="rounded-lg bg-[#19112e]/85 px-3 py-2 text-xs font-semibold text-violet-200">Imagem nítida</span>
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 z-10 w-0.5 -translate-x-1/2 bg-violet-200 shadow-[0_0_12px_rgba(173,126,255,.9)]" style={{ left: position + "%" }}>
          <span className="absolute left-1/2 top-1/2 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-violet-200/60 bg-[#211332] text-white shadow-lg">
            <ChevronsLeftRight className="size-5" />
          </span>
        </div>
        <input type="range" min={0} max={100} value={position} onChange={(event) => setPosition(Number(event.target.value))} aria-label="Divisão da comparação ilustrativa de nitidez" aria-valuetext={position + "% de imagem suavizada"} className="absolute inset-0 z-20 m-0 size-full cursor-ew-resize opacity-0" />
      </div>
      <p className="text-xs text-muted-foreground">Imagem original ilustrativa com efeito visual simulado; não é uma captura de jogo nem um resultado medido do Comfort.</p>
    </section>
  );
}

function ComfortDetails() {
  return (
    <section className="mx-auto max-w-[1400px] space-y-7 px-5 pt-6 pb-16 sm:px-8 lg:space-y-12 lg:px-10 lg:pt-8">
      <Link to="/loja" search={{}} className="inline-flex items-center gap-2 rounded-lg px-1 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary">
        <ArrowLeft className="size-4" aria-hidden="true" /> Voltar à loja
      </Link>
      <section className="grid items-stretch gap-5 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)] lg:gap-7">
        <div className="relative isolate aspect-video min-w-0 overflow-hidden rounded-3xl border border-primary/25 bg-[#0a0810] shadow-[0_10px_50px_rgba(126,65,238,.12)]">
          <Image src={comfortProduct.image} alt="Arte de apresentação do Vyron Comfort" fill priority sizes="(min-width: 1024px) 60vw, 100vw" className="object-cover object-right" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,rgba(5,3,12,.9),transparent_34%)]" />
          <div className="absolute inset-x-5 bottom-5 flex items-center gap-3 sm:inset-x-7 sm:bottom-7">
            <div className="h-8 w-1 shrink-0 rounded-full bg-primary shadow-[0_0_14px_var(--primary)]" aria-hidden="true" />
            <div>
              <span className="text-xs font-semibold text-violet-200">Vyron Comfort</span>
              <p className="text-sm font-medium text-white/85">Apresentação do produto</p>
            </div>
          </div>
        </div>
        <div className="flex min-w-0 flex-col justify-center rounded-3xl border border-white/10 bg-gradient-to-br from-[#211234] via-[#150d22] to-[#100b19] p-6 sm:p-8 lg:p-9">
          <h1 className="text-[clamp(2.4rem,4.1vw,4rem)] font-extrabold leading-[1.02] tracking-tight">Vyron <span className="block bg-gradient-to-r from-violet-200 to-violet-500 bg-clip-text text-transparent">Comfort</span></h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">Gráficos de PC nos seus jogos, suas lojas de PC no mesmo lugar e prioridade no suporte.</p>
          <div className="my-6 border-t border-violet-200/10" />
          <p className="mb-3 text-xs font-medium text-muted-foreground">Pagamento único de <strong className="text-lg font-bold tabular-nums text-violet-100">{comfortProduct.price}</strong></p>
          <ComfortActivation />
          <p className="mt-2.5 max-w-sm text-center text-xs text-muted-foreground">Sem mensalidade.</p>
        </div>
      </section>
      <ComfortComparison />
      <section className="grid items-center gap-6 overflow-hidden rounded-3xl border border-violet-200/10 bg-gradient-to-br from-[#1a1028] via-[#121220] to-[#10232d] p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-8">
        <div>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Suas plataformas em um só lugar</h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">Conheça as lojas listadas no painel de conexões da Vyron.</p>
          <Link to="/conexoes" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-violet-200 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-primary">Ver conexões <ArrowRight className="size-4" aria-hidden="true" /></Link>
        </div>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6 lg:grid-cols-3 xl:grid-cols-6">
          {comfortPlatforms.map((platform) => (
            <div key={platform.id} className="flex min-w-0 flex-col items-center gap-2 rounded-2xl border border-violet-100/10 bg-black/20 p-3 text-center">
              <Image src={"/images/stores/" + platform.id + ".png"} alt="" width={46} height={46} className="size-11 shrink-0 rounded-xl object-contain" />
              <span className="w-full truncate text-[11px] font-semibold text-white/80" title={platform.name}>{platform.name}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="space-y-5">
        <h2 className="text-2xl font-bold tracking-tight">Mais da sua experiência Vyron</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {comfortBenefits.map(({ icon: Icon, title, description }) => (
            <article key={title} className="flex items-start gap-4 rounded-2xl border border-white/10 bg-card/75 p-5 transition-colors hover:border-primary/40">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-violet-300"><Icon className="size-5" aria-hidden="true" /></span>
              <div><h3 className="font-bold">{title}</h3><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p></div>
            </article>
          ))}
        </div>
      </section>
      <div className="flex flex-col items-center gap-3 border-t border-white/10 pt-8 text-center">
        <ComfortActivation />
        <p className="text-xs text-muted-foreground">Pagamento único · {comfortProduct.price}</p>
      </div>
    </section>
  );
}
