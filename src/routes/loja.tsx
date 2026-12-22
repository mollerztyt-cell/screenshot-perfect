import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/loja")({
  validateSearch: (search: Record<string, unknown>): { produto?: "comfort" | "mobile" } =>
    search.produto === "comfort" || search.produto === "mobile"
      ? { produto: search.produto }
      : {},
  component: LojaPage,
  head: () =>
    pageHead("Loja", "Conheça Expansões, Comfort, Mobile e licenças adicionais do Vyron."),
});

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import Image from "@/components/arena/image";
import { ArrowLeft, ArrowRight, Check, ChevronsLeftRight, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { grantComfort, useComfort } from "@/lib/comfort";
import { useComfortCompareImages } from "@/lib/comfort-compare-image";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  mobileComfortCombo,
  mobileComfortSeparatePrice,
  shouldOfferMobileComfortCombo,
  storeProducts as products,
} from "@/lib/store-products";

const accents = ["#f5c518", "#a36aff", "#69dba4", "#faf9ff"];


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


const ownedKey = (id: string) => `vyron.owned.${id}`;
const OWNED_EVENT = "vyron:owned-changed";

function useOwned(id: string): [boolean, (combo?: boolean) => boolean] {
  const comfort = useComfort();
  const [owned, setOwned] = useState(false);
  useEffect(() => {
    const sync = () => {
      // Licença Adicional é "cada uma" (presente): nunca vira "já é seu",
      // senão a segunda licença fica impossível de comprar.
      if (id === "licenca") {
        setOwned(false);
        return;
      }
      if (id === "comfort") {
        setOwned(comfort);
        return;
      }
      try {
        setOwned(window.localStorage.getItem(ownedKey(id)) === "1");
      } catch {
        setOwned(false);
      }
    };
    sync();
    window.addEventListener(OWNED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(OWNED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [id, comfort]);
  const buy = (combo = false): boolean => {
    // Compra simulada (sem pagamento real): pagamento/conta vêm com o Supabase.
    // Combo só existe na compra do Mobile; fora dela, ignora a flag.
    const isCombo = combo && id === "mobile";
    // Snapshot pra desfazer escrita parcial: se gravar o Mobile e falhar no
    // Comfort, o combo some da oferta e a pessoa perde o desconto.
    const keys = isCombo ? [ownedKey("mobile"), ownedKey("comfort")] : [ownedKey(id)];
    const previous = new Map<string, string | null>();
    try {
      for (const key of keys) previous.set(key, window.localStorage.getItem(key));
      if (id === "licenca") {
        // Conta quantas licenças já foram compradas ("1" antigo = uma).
        const count = Number.parseInt(previous.get(ownedKey(id)) ?? "", 10);
        window.localStorage.setItem(
          ownedKey(id),
          String((Number.isFinite(count) && count > 0 ? count : 0) + 1),
        );
      } else {
        for (const key of keys) window.localStorage.setItem(key, "1");
      }
      if ((id === "comfort" || isCombo) && !grantComfort()) {
        throw new Error("comfort não gravou");
      }
    } catch {
      for (const [key, value] of previous) {
        try {
          if (value === null) window.localStorage.removeItem(key);
          else window.localStorage.setItem(key, value);
        } catch {
          /* storage indisponível */
        }
      }
      return false;
    }
    if (id !== "licenca") setOwned(true);
    window.dispatchEvent(new Event(OWNED_EVENT));
    return true;
  };
  return [owned, buy];
}

function BuyDialog({
  product,
  owned,
  onBuy,
  trigger,
  open: controlledOpen,
  onOpenChange,
}: {
  product: (typeof products)[number];
  owned: boolean;
  onBuy: (combo?: boolean) => boolean;
  trigger: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [choice, setChoice] = useState<"combo" | "mobile">("combo");
  const open = controlledOpen ?? internalOpen;
  // Abertura pela URL (?produto=mobile) não passa pelo onOpenChange: sem
  // isto, reabrir o diálogo mantém a escolha anterior em vez do combo.
  useEffect(() => {
    if (open) setChoice("combo");
  }, [open]);
  const setOpen = (next: boolean) => {
    if (next) setChoice("combo");
    if (controlledOpen === undefined) setInternalOpen(next);
    onOpenChange?.(next);
  };
  const hasComfort = useComfort();
  const showCombo =
    product.id === "mobile" && shouldOfferMobileComfortCombo(owned, hasComfort);
  const separatePrice = mobileComfortSeparatePrice();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-md border-white/10 bg-[#100d19]">
        <DialogTitle>
          {showCombo
            ? "Jogar no celular"
            : owned
              ? `${product.title} já é seu`
              : `Comprar ${product.title}`}
        </DialogTitle>
        <DialogDescription>
          {showCombo
            ? "Pagamento único, sem mensalidade."
            : `${product.price} · ${product.priceLabel.toLowerCase()}.`}
        </DialogDescription>
        {showCombo ? (
          <div role="radiogroup" aria-label="Como você quer comprar" className="grid gap-3">
            <label
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary",
                choice === "combo"
                  ? "border-primary bg-primary/10"
                  : "border-white/10 bg-white/5 hover:border-white/25",
              )}
            >
              <input
                type="radio"
                name="mobile-comfort-choice"
                value="combo"
                checked={choice === "combo"}
                onChange={() => setChoice("combo")}
                className="mt-1 size-5 shrink-0 accent-violet-500"
              />
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{mobileComfortCombo.title}</span>
                <span className="mt-0.5 block text-sm text-muted-foreground">
                  Tudo que você precisa pra jogar no celular.
                </span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block text-sm text-muted-foreground line-through tabular-nums">
                  {separatePrice}
                </span>
                <span className="block font-extrabold tabular-nums">{mobileComfortCombo.price}</span>
              </span>
            </label>
            <label
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary",
                choice === "mobile"
                  ? "border-primary bg-primary/10"
                  : "border-white/10 bg-white/5 hover:border-white/25",
              )}
            >
              <input
                type="radio"
                name="mobile-comfort-choice"
                value="mobile"
                checked={choice === "mobile"}
                onChange={() => setChoice("mobile")}
                className="mt-1 size-5 shrink-0 accent-violet-500"
              />
              <span className="min-w-0 flex-1">
                <span className="block font-bold">Só o Mobile</span>
                <span className="mt-0.5 block text-sm text-muted-foreground">
                  Só funciona junto com o Comfort.
                </span>
              </span>
              <span className="shrink-0 font-extrabold tabular-nums">{product.price}</span>
            </label>
          </div>
        ) : product.id === "mobile" && !owned ? (
          <p className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm font-semibold text-violet-200">
            {hasComfort ? "Você já tem o Comfort" : "Precisa também do Vyron Comfort"}
          </p>
        ) : null}
        {showCombo ? null : (
          <p className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-muted-foreground">
            {owned
              ? "Este item já está ativo neste navegador."
              : "Compra simulada: nenhum pagamento é cobrado agora. O pagamento de verdade entra com a conta Vyron (Supabase); até lá, confirmar aqui ativa o item neste navegador pra você testar tudo."}
          </p>
        )}
        {!owned && (
          <button
            type="button"
            onClick={() => {
              const combo = showCombo && choice === "combo";
              if (!onBuy(combo)) {
                toast.error("Não deu pra registrar a compra simulada", {
                  description:
                    "O navegador bloqueou o armazenamento local. Libere o armazenamento deste site e tente de novo.",
                });
                return;
              }
              setOpen(false);
              toast.success(combo ? "Combo ativado" : `${product.title} ativado`, {
                description: "Compra simulada registrada neste navegador.",
              });
            }}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-2xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground transition hover:brightness-110"
          >
            {showCombo
              ? choice === "combo"
                ? `Comprar combo · ${mobileComfortCombo.price}`
                : `Comprar Mobile · ${product.price}`
              : `Confirmar compra simulada · ${product.price}`}
          </button>
        )}
        {showCombo && (
          <p className="text-center text-xs text-muted-foreground">
            Compra simulada: nada é cobrado agora.
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ProductBuyButton({
  product,
  accent,
  open,
  onOpenChange,
}: {
  product: (typeof products)[number];
  accent: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [owned, buy] = useOwned(product.id);
  return (
    <BuyDialog
      product={product}
      owned={owned}
      onBuy={buy}
      open={open}
      onOpenChange={onOpenChange}
      trigger={
        <button
          type="button"
          aria-label={owned ? `${product.title} já é seu` : `Comprar ${product.title}`}
          style={{ backgroundColor: accent, color: "#111019" }}
          className="absolute right-4 bottom-4 z-10 flex size-10 items-center justify-center rounded-full transition-[box-shadow,filter] duration-300 group-hover:shadow-[0_0_20px_var(--shop-accent)] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          {owned ? (
            <Check className="size-5" aria-hidden="true" />
          ) : (
            <ArrowRight className="size-5 transition-transform duration-300 group-hover:translate-x-0.5 motion-reduce:transform-none" aria-hidden="true" />
          )}
        </button>
      }
    />
  );
}

function LojaPage() {
  const { produto } = Route.useSearch();
  const navigate = useNavigate();
  const hasComfort = useComfort();
  const [hasMobile] = useOwned("mobile");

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
            style={{ animationDelay: `${i * 70}ms`, "--shop-accent": accents[i % accents.length]! } as CSSProperties}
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
                {p.badge ? (
                  <span className="mb-2 inline-flex rounded-full bg-primary px-2.5 py-1 text-[11px] font-bold tracking-wide text-primary-foreground uppercase shadow-[0_0_16px_color-mix(in_srgb,var(--shop-accent)_45%,transparent)]">
                    {p.badge}
                  </span>
                ) : null}
                <h2 className="text-[clamp(1.25rem,1.65vw,1.75rem)] font-extrabold tracking-tight text-balance">{p.id === "licenca" ? <span className="block max-w-min text-[clamp(1.3rem,2.3vw,3rem)] leading-none">{p.title}</span> : p.title}</h2>
                <p className="mt-2 max-w-[220px] text-[13px] leading-snug text-white [text-shadow:0_1px_4px_black]">{p.description}</p>
                {p.id === "mobile" && (
                  <p className="mt-2 max-w-[220px] text-[13px] leading-snug font-bold text-violet-300 [text-shadow:0_1px_4px_black]">
                    {hasComfort
                      ? "Você já tem o Comfort"
                      : hasMobile
                        ? "Precisa também do Vyron Comfort"
                        : `Combo com o Comfort: ${mobileComfortCombo.price}`}
                  </p>
                )}
              </div>
              <div>
                <p className="text-xs text-white/85">{p.priceLabel}</p>
                <p className="text-[clamp(1.25rem,1.65vw,1.75rem)] font-extrabold tracking-tight whitespace-nowrap tabular-nums" style={{ color: accents[i % accents.length]! }}>{p.price}</p>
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
                  style={{ backgroundColor: accents[i % accents.length]!, color: "#111019" }}
                  className="absolute right-4 bottom-4 flex size-10 items-center justify-center rounded-full transition-[box-shadow,filter] duration-300 group-hover:shadow-[0_0_20px_var(--shop-accent)] group-hover:brightness-110"
                >
                  <ArrowRight className="size-5 transition-transform duration-300 group-hover:translate-x-0.5 motion-reduce:transform-none" />
                </span>
              </Link>
            ) : (
              <ProductBuyButton
                product={p}
                accent={accents[i % accents.length]!}
                open={p.id === "mobile" && produto === "mobile" ? true : undefined}
                onOpenChange={
                  p.id === "mobile" && produto === "mobile"
                    ? (next) => {
                        if (!next) void navigate({ to: "/loja", search: {}, replace: true });
                      }
                    : undefined
                }
              />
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
  { title: "Qualidade por emulador", description: "Baixo, Médio, Alto, Ultra ou Personalizado. Ajustes de qualidade antes de abrir o jogo." },
  { title: "Multiplayer", description: "Explore as opções de multiplayer do launcher." },
  { title: "Perfis de controle", description: "Personalize os mapeamentos de controle para cada console." },
  { title: "Filtro de TV antiga", description: "TV de tubo, tubo curvo ou linhas leves nos clássicos 2D." },
  { title: "Atendimento na frente", description: "Prioridade no atendimento e nos pedidos de jogo." },
  { title: "Mais conexões no download", description: "Opções de conexão para downloads." },
  { title: "Troca de PC", description: "Gerencie a licença ao trocar de computador." },
  { title: "Perfil animado", description: "Personalização de foto, capa e selos do perfil." },
];

function ComfortActivation() {
  const [owned, buy] = useOwned("comfort");
  if (owned) {
    return (
      <p className="inline-flex min-h-14 w-full max-w-sm items-center justify-center gap-2 rounded-2xl bg-emerald-500/15 px-8 py-4 text-base font-bold text-emerald-300 ring-1 ring-emerald-400/40">
        <Check className="size-5" aria-hidden="true" /> Comfort ativo
      </p>
    );
  }
  return (
    <BuyDialog
      product={comfortProduct}
      owned={owned}
      onBuy={buy}
      trigger={
        <button type="button" className="inline-flex min-h-14 w-full max-w-sm items-center justify-center rounded-2xl bg-[#7c3ddd] px-8 py-4 text-base font-bold text-white shadow-[0_12px_26px_rgba(124,61,221,.38)] transition hover:brightness-110 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
          Ativar por {comfortProduct.price}
        </button>
      }
    />
  );
}

function ComfortComparison() {
  const [position, setPosition] = useState(50);
  const images = useComfortCompareImages();
  return (
    <section aria-labelledby="comfort-comparison-title" className="mx-auto w-full max-w-[min(1164px,78vw)] space-y-4 max-sm:max-w-full">
      <h2 id="comfort-comparison-title" className="text-2xl font-bold tracking-tight">Arraste e veja a diferença</h2>
      <div className="relative isolate aspect-[16/9] overflow-hidden rounded-[20px] bg-[#100c1d] focus-within:ring-2 focus-within:ring-primary sm:rounded-[20px]">
        {images && (
          <>
            <img src={images.with} alt="GTA San Andreas com gráficos aprimorados" className="absolute inset-0 size-full object-cover" draggable={false} />
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden" style={{ clipPath: "inset(0 " + (100 - position) + "% 0 0)" }}>
              <img src={images.without} alt="" className="absolute inset-0 size-full object-cover" draggable={false} />
            </div>
          </>
        )}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-3 top-3 z-10 flex justify-between sm:inset-x-5 sm:top-5">
          <span className="rounded-lg bg-black/75 px-3 py-2 text-xs font-semibold text-white">Sem Comfort</span>
          <span className="rounded-lg bg-[#19112e]/85 px-3 py-2 text-xs font-semibold text-violet-200">Com Comfort</span>
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 z-10 w-0.5 -translate-x-1/2 bg-white" style={{ left: position + "%" }}>
          <span className="absolute left-1/2 top-1/2 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#14111c] shadow-lg">
            <ChevronsLeftRight className="size-5" />
          </span>
        </div>
        <span aria-hidden="true" className="pointer-events-none absolute right-3 bottom-3 z-10 rounded-lg bg-black/70 px-2.5 py-1.5 text-[11px] font-semibold whitespace-nowrap text-white/85 sm:right-5 sm:bottom-5">Imagem ilustrativa</span>
        <input type="range" min={0} max={100} value={position} onChange={(event) => setPosition(Number(event.target.value))} aria-label="Divisão da comparação entre gráficos originais e aprimorados" aria-valuetext={position + "% da versão original"} className="absolute inset-0 z-20 m-0 size-full cursor-ew-resize opacity-0" />
      </div>
    </section>
  );
}

function ComfortDetails() {
  return (
    <section className="mx-auto max-w-[1600px] space-y-12 px-[5.2%] pt-5 pb-14 text-white lg:space-y-16">
      <div>
        <Link to="/loja" search={{}} className="mb-5 inline-flex items-center gap-2 text-sm text-white/55 hover:text-white">
          <ArrowLeft className="size-4" aria-hidden="true" /> Loja
        </Link>
        <section className="grid items-center gap-8 lg:grid-cols-[minmax(0,2.5fr)_minmax(0,1fr)] lg:gap-[3.5%] lg:pr-[8%]">
          <div className="relative isolate aspect-video min-w-0 overflow-hidden rounded-[20px] border border-[#8055b6]/50 bg-[#08070c] shadow-[0_0_55px_rgba(124,61,221,.23)]">
            <Image src={comfortProduct.image} alt="Arte de apresentação do Vyron Comfort" fill priority sizes="(min-width: 1024px) 60vw, 100vw" className="object-cover" />
          </div>
          <div className="flex min-w-0 flex-col justify-center">
            <h1 className="text-[clamp(2.8rem,4.6vw,4.4rem)] font-extrabold leading-[.98] tracking-tight">Vyron <span className="block">Comfort</span></h1>
            <p className="mt-5 mb-6 text-base leading-relaxed text-white/75">Gráficos de PC nos seus jogos, suas lojas de PC no mesmo lugar, e prioridade quando você precisar.</p>
            <ComfortActivation />
            <p className="mt-2.5 text-center text-xs text-white/50">Pagamento único, sem mensalidade</p>
          </div>
        </section>
      </div>
      <ComfortComparison />
      <section className="flex flex-wrap items-center justify-between gap-8 rounded-[20px] bg-gradient-to-r from-[#111216] via-[#10151e] to-[#0d2230] px-[3.5%] py-10">
        <div>
          <h2 className="text-[clamp(1.6rem,2.5vw,2.2rem)] font-bold tracking-tight">Suas lojas de PC dentro do Vyron</h2>
          <p className="mt-2 max-w-[510px] text-sm leading-relaxed text-white/50">Steam, Epic, EA, Ubisoft, Battle.net e Xbox. Conheça as lojas disponíveis no painel de conexões do Vyron.</p>
        </div>
        <div className="grid shrink-0 grid-cols-3 gap-3">
          {comfortPlatforms.map((platform, index) => (
            <div key={platform.id} className="flex size-[60px] items-center justify-center rounded-2xl shadow-lg" style={{ background: ["#12618d","#29292d","#e83d48","#225bdb","#168bdf","#279c39"][index], boxShadow: "0 7px 18px " + ["#12618d66","#29292d66","#e83d4866","#225bdb66","#168bdf66","#279c3966"][index] }}>
              <Image src={"/images/stores/" + platform.id + ".png"} alt={platform.name} width={60} height={60} className="size-full rounded-2xl object-contain" />
            </div>
          ))}
        </div>
      </section>
      <section className="grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {comfortBenefits.map(({ title, description }) => (
          <article key={title}>
            <h3 className="text-base font-bold">{title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-white/50">{description}</p>
          </article>
        ))}
      </section>
      <div className="mx-auto w-full max-w-[216px]"><ComfortActivation /></div>
    </section>
  );
}
