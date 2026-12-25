import { storeIcon } from "@/lib/store-icons";
import {
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowRight,
  Check,
  Download,
  Gamepad2,
  Headset,
  MonitorUp,
  UserRound,
  Users,
} from "lucide-react";
import Image from "@/components/arena/image";
import { useGiftCount, useOwned, type StoreProduct } from "@/components/arena/store/store-purchase";
import { useAccess, usePrice } from "@/components/arena/access/access";
import { PlanPicker, PlanTable } from "@/components/arena/access/plan-picker";
import { PLANS, type PlanId } from "@/components/arena/access/plans";
import type { OfferId } from "@/components/arena/checkout/checkout-api";
import {
  COMFORT_THUMB,
  ComfortScene,
  GiftScene,
  MobileScene,
} from "@/components/arena/store/store-scenes";
import { MobileDetails } from "@/components/arena/store/store-mobile";
import { TubeDemo } from "@/components/arena/store/store-tube";
import { VyronScene } from "@/components/arena/store/store-vyron";
import { assetUrl } from "@/lib/assets";
import { useComfort } from "@/lib/comfort";
import { useProfileIdentity } from "@/lib/profile";
import {
  mobileComfortCombo,
  mobileComfortSeparatePrice,
  shouldOfferMobileComfortCombo,
  storeProducts,
} from "@/lib/store-products";
import "./store-showroom.css";

/**
 * A Loja: um produto por vez, com a tela inteira pra pessoa mexer nele
 * antes de comprar. Embaixo, a prateleira troca de produto.
 */
export const STORE_ORDER = ["vyron", "vyron-steam", "comfort", "mobile", "licenca"] as const;
export type StoreProductId = (typeof STORE_ORDER)[number];

type Pitch = {
  /** Luz da cena. */
  tint: string;
  hook?: string;
  /** Frase do convite final, embaixo de tudo. */
  closing?: string;
  want: string;
  /** Depois de comprar: o que fazer agora. */
  next?: {
    to: "/consoles" | "/emuladores" | "/celular" | "/meus-jogos" | "/vyron-steam";
    label: string;
  };
  thumb: string;
  thumbAt?: string;
};

const PITCH: Record<StoreProductId, Pitch> = {
  vyron: {
    tint: "#8b46ff",
    hook: "Todos os seus consoles numa tela só.",
    want: "Quero o Vyron",
    next: { to: "/consoles", label: "Escolher um jogo" },
    thumb: "",
  },
  comfort: {
    tint: "#a36aff",
    hook: "Seus jogos como você lembra deles.",
    closing: "Hora de matar a saudade.",
    want: "Quero o Comfort",
    next: { to: "/emuladores", label: "Ligar o Ultra nos emuladores" },
    thumb: COMFORT_THUMB,
    thumbAt: "58% 60%",
  },
  "vyron-steam": {
    tint: "#7c3aed",
    hook: "Os jogos do seu Vyron, na sua Steam.",
    closing: "Um clique e ele aparece na sua biblioteca.",
    want: "Quero o Vyron Steam",
    next: { to: "/vyron-steam", label: "Entrar no Vyron Steam" },
    thumb: "https://images.launchbox-app.com/bb31d8db-eba5-4d54-b0d4-1b15bb6c2c44.jpg",
    thumbAt: "50% 35%",
  },
  mobile: {
    tint: "#69dba4",
    hook: "Começa no PC, continua no sofá.",
    closing: "Seu PC inteiro no bolso.",
    want: "Quero o Mobile",
    next: { to: "/celular", label: "Conectar meu celular" },
    thumb: "/images/mobile-hands-cinematic.webp",
    thumbAt: "88% 40%",
  },
  licenca: {
    tint: "#f5c518",
    hook: "Chame alguém pra jogar com você.",
    want: "Quero dar de presente",
    thumb: "",
  },
};

const productOf = (id: StoreProductId): StoreProduct =>
  storeProducts.find((product) => product.id === id)!;

/** Cena simples do Vyron Steam: capas famosas esperando o clique. */
function VyronSteamScene() {
  const covers = [
    {
      name: "The Warriors",
      src: "https://images.launchbox-app.com/bb31d8db-eba5-4d54-b0d4-1b15bb6c2c44.jpg",
    },
    {
      name: "Resident Evil 4",
      src: "https://images.igdb.com/igdb/image/upload/t_cover_big_2x/co2wki.jpg",
    },
    {
      name: "Shadow of the Colossus",
      src: "https://images.igdb.com/igdb/image/upload/t_cover_big/co272w.jpg",
    },
    {
      name: "Bully",
      src: "https://raw.githubusercontent.com/libretro-thumbnails/Sony_-_PlayStation_2/master/Named_Boxarts/Bully%20%28USA%29.png",
    },
  ];
  return (
    <div className="ls-scene ls-steam" aria-hidden="true">
      {covers.map((cover, i) => (
        <img
          key={cover.name}
          src={cover.src}
          alt=""
          draggable={false}
          loading="lazy"
          className="ls-steam-cover"
          style={{ "--ls-i": i } as CSSProperties}
        />
      ))}
    </div>
  );
}

function ShelfTab({
  id,
  selected,
  onPick,
}: {
  id: StoreProductId;
  selected: boolean;
  onPick: (id: StoreProductId) => void;
}) {
  const [owned] = useOwned(id);
  const product = productOf(id);
  const { tint, thumb, thumbAt } = PITCH[id];
  return (
    <button
      type="button"
      role="tab"
      id={`loja-aba-${id}`}
      aria-controls="loja-produto"
      aria-selected={selected}
      tabIndex={selected ? 0 : -1}
      onClick={() => onPick(id)}
      className="ls-tab"
      style={{ "--ls-tint": tint } as CSSProperties}
    >
      <span className="ls-tab-art" data-contain={thumb ? undefined : ""}>
        <img
          src={assetUrl(thumb || product.image)}
          alt=""
          draggable={false}
          onError={(event) => {
            // Sem internet: a arte do produto no lugar da captura.
            const backup = assetUrl(product.image);
            if (event.currentTarget.getAttribute("src") !== backup) {
              event.currentTarget.src = backup;
            }
          }}
          style={{ objectPosition: thumbAt }}
        />
      </span>
      <span className="min-w-0">
        <span className="ls-tab-name">{product.title}</span>
        {owned ? (
          <span className="ls-tab-owned">
            <Check className="size-4" strokeWidth={3} aria-hidden="true" /> É seu
          </span>
        ) : (
          <span className="ls-tab-price">
            {FROM.includes(id) ? startsAt(product.price) : product.price}
          </span>
        )}
      </span>
    </button>
  );
}

/** Compra de verdade: abre o checkout do Pix já no produto certo. */
function CheckoutLink({
  id,
  plan,
  combo = false,
  first = false,
  children,
}: {
  id: StoreProductId;
  /** Legacy ou Infinity: só vale pro Vyron. */
  plan?: PlanId;
  /** Mobile com o Comfort junto. */
  combo?: boolean;
  first?: boolean;
  children: ReactNode;
}) {
  const search: { produto?: OfferId; junto?: boolean; presente?: boolean } =
    id === "licenca"
      ? { presente: true }
      : { produto: id === "vyron" ? (plan ?? "legacy") : id, ...(combo ? { junto: true } : {}) };
  return (
    <Link to="/comprar" search={search} data-pad-first={first || undefined} className="ls-buy">
      {children}
    </Link>
  );
}

/** Estes funcionam dentro do Vyron: sem ele, não adianta vender. */
const NEEDS_VYRON: readonly StoreProductId[] = ["comfort", "mobile"];
/** Estes têm dois preços, o do Legacy e o do Infinity. */
const FROM: readonly StoreProductId[] = ["vyron", "licenca"];
const startsAt = (price: string) => `Desde ${price.replace(" ", "\u00a0")}`;

function Copy({
  id,
  plan,
  onPlan,
  giftTo,
  onGiftTo,
  onDetails,
  onSelect,
}: {
  id: StoreProductId;
  plan: PlanId;
  onPlan: (plan: PlanId) => void;
  giftTo: string;
  onGiftTo: (name: string) => void;
  /** Só quando há mais coisa embaixo. */
  onDetails: (() => void) | undefined;
  onSelect: (id: StoreProductId) => void;
}) {
  const product = productOf(id);
  const pitch = PITCH[id];
  const [owned] = useOwned(id);
  const [hasMobile] = useOwned("mobile");
  const hasComfort = useComfort();
  const gifts = useGiftCount();
  const { ready, vyron, infinity } = useAccess();
  const upgrade = usePrice("infinity-upgrade");
  const canUpgrade = id === "vyron" && vyron && !infinity;
  const needsVyron = ready && !vyron && !owned && NEEDS_VYRON.includes(id);
  // O Mobile sozinho não liga: o próximo passo é o Comfort.
  const needsComfort = id === "mobile" && owned && !hasComfort;

  return (
    <div className="ls-copy">
      <h2 className="ls-name">{product.title}</h2>
      {pitch.hook && <p className="ls-hook">{pitch.hook}</p>}
      <p className="ls-text">{product.description}</p>
      {id === "licenca" && (
        <label className="ls-gift-field">
          <span>Pra quem é?</span>
          <input
            type="text"
            value={giftTo}
            maxLength={18}
            placeholder="Escreva o nome"
            autoComplete="off"
            onChange={(event) => onGiftTo(event.target.value)}
          />
        </label>
      )}

      {owned ? (
        <div className="ls-owned" role="status">
          <Check className="size-6" strokeWidth={3} aria-hidden="true" />
          {canUpgrade ? "Você tem o Legacy" : id === "vyron" ? "O Infinity é seu" : "Já é seu"}
        </div>
      ) : id === "vyron" ? (
        <div className="ls-plans">
          <PlanPicker name="loja-plano" plan={plan} onPick={onPlan} />
          <p>{product.priceLabel}</p>
        </div>
      ) : (
        <div className="ls-price">
          <strong>{FROM.includes(id) ? startsAt(product.price) : product.price}</strong>
          <span>{product.priceLabel}</span>
        </div>
      )}
      {canUpgrade && (
        <p className="ls-combo">
          Com o Infinity entram Switch, Wii U, 3DS, PS4, PS5, Xbox One e PC.
        </p>
      )}

      {needsVyron && <p className="ls-combo">Funciona dentro do Vyron, que você ainda não tem.</p>}
      {id === "mobile" && !owned && !needsVyron && (
        <p className="ls-combo">
          {hasComfort ? (
            "Você já tem o Comfort, é só ligar."
          ) : shouldOfferMobileComfortCombo(hasMobile, hasComfort) ? (
            <>
              Funciona junto com o Comfort.
              <span>
                Os dois no combo: <s>{mobileComfortSeparatePrice()}</s>{" "}
                <strong>{mobileComfortCombo.price}</strong>
              </span>
            </>
          ) : (
            "Funciona junto com o Comfort."
          )}
        </p>
      )}
      {needsComfort && <p className="ls-combo">Falta só o Comfort pra funcionar.</p>}
      {id === "licenca" && gifts > 0 && (
        <p className="ls-combo" role="status">
          {gifts === 1 ? "Você já comprou 1 licença." : `Você já comprou ${gifts} licenças.`}
        </p>
      )}

      <div className="ls-actions">
        {needsVyron ? (
          <Link to="/comprar" data-pad-first className="ls-buy">
            Quero o Vyron primeiro
          </Link>
        ) : canUpgrade ? (
          <CheckoutLink id={id} plan="infinity" first>
            Passar pro Infinity · {upgrade}
          </CheckoutLink>
        ) : !owned ? (
          <CheckoutLink id={id} plan={plan} first>
            {id === "vyron" ? `Quero o ${PLANS[plan].name}` : pitch.want}
          </CheckoutLink>
        ) : needsComfort ? (
          <button
            type="button"
            data-pad-first
            onClick={() => onSelect("comfort")}
            className="ls-buy"
          >
            Ver o Comfort
            <ArrowRight className="size-5" aria-hidden="true" />
          </button>
        ) : (
          pitch.next && (
            <Link to={pitch.next.to} data-pad-first className="ls-buy">
              {pitch.next.label}
              <ArrowRight className="size-5" aria-hidden="true" />
            </Link>
          )
        )}
        {onDetails && (
          <button type="button" onClick={onDetails} className="ls-more">
            {id === "mobile"
              ? "Ver como funciona"
              : id === "vyron"
                ? "Comparar os dois"
                : "Ver tudo que vem"}
            <ArrowDown className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* O que vem em cada um                                                 */
/* ------------------------------------------------------------------ */

const PC_STORES = [
  { id: "steam", name: "Steam", color: "#12618d" },
  { id: "epic", name: "Epic Games", color: "#000000" },
  { id: "ea", name: "EA", color: "#e83d48" },
  { id: "ubisoft", name: "Ubisoft", color: "#225bdb" },
  { id: "battle", name: "Battle.net", color: "#168bdf" },
  { id: "xbox", name: "Xbox", color: "#279c39" },
];

const COMFORT_EXTRAS = [
  {
    title: "Jogue com os amigos",
    description: "Abra uma sala e até 3 amigos jogam no seu PC pela internet.",
    icon: Users,
  },
  {
    title: "Um controle pra cada jogo",
    description: "Até 5 perfis por controle: um pra luta, outro pra corrida.",
    icon: Gamepad2,
  },
  {
    title: "Perfil animado",
    description: "Foto que se mexe, capa própria e o selo do Comfort.",
    icon: UserRound,
  },
  {
    title: "Atendimento na frente",
    description: "Suas dúvidas e seus pedidos de jogo passam primeiro.",
    icon: Headset,
  },
  {
    title: "Mais conexões no download",
    description: "Cada jogo baixa com mais conexões ao mesmo tempo.",
    icon: Download,
  },
  {
    title: "Troca de PC grátis",
    description: "Leve sua licença pra outro computador, todo mês se precisar.",
    icon: MonitorUp,
  },
];

function ComfortDetails() {
  return (
    <>
      <TubeDemo />
      <section className="ls-stores">
        <div>
          <h2 className="ls-h2">Suas lojas de PC dentro do Vyron</h2>
          <p className="ls-text">Conecte cada uma no painel de Conexões.</p>
        </div>
        <ul>
          {PC_STORES.map((store) => (
            <li key={store.id} style={{ background: store.color }}>
              <Image
                src={storeIcon(store.id)}
                alt={store.name}
                width={72}
                height={72}
                className="size-full object-contain"
              />
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="ls-extras-title">
        <h2 id="ls-extras-title" className="ls-h2">
          E ainda vem com
        </h2>
        <ul className="ls-steps">
          {COMFORT_EXTRAS.map(({ title, description, icon: Icon }) => (
            <li key={title}>
              <Icon className="size-8" strokeWidth={1.6} aria-hidden="true" />
              <h3>{title}</h3>
              <p>{description}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

/** Última chance de comprar, pra quem leu até o fim. */
function Closing({ id }: { id: StoreProductId }) {
  const product = productOf(id);
  const [owned] = useOwned(id);
  const hasComfort = useComfort();
  const { ready, vyron } = useAccess();
  if (owned || (ready && !vyron)) return null;
  // Mobile sozinho não funciona: aqui o preço já é o dos dois juntos.
  const combo = id === "mobile" && shouldOfferMobileComfortCombo(false, hasComfort);
  return (
    <section className="ls-closing">
      <div>
        <p className="ls-h2">{PITCH[id].closing}</p>
        <p className="ls-text">
          {combo ? "O Mobile funciona junto com o Comfort, então aqui vão os dois. " : null}
          Paga uma vez só, sem mensalidade.
          {id === "mobile" ? " Em beta, só pra Android." : null}
        </p>
      </div>
      <div className="ls-closing-buy">
        {combo && <s>{mobileComfortSeparatePrice()}</s>}
        <CheckoutLink id={id} combo={combo}>
          {combo ? "Quero os dois" : PITCH[id].want} ·{" "}
          {combo ? mobileComfortCombo.price : product.price}
        </CheckoutLink>
      </div>
    </section>
  );
}

export function StoreShowroom({
  selected,
  onSelect,
}: {
  selected: StoreProductId;
  onSelect: (id: StoreProductId) => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const detailsRef = useRef<HTMLDivElement>(null);
  const [giftTo, setGiftTo] = useState("");
  const { name: from } = useProfileIdentity();
  const { vyron, infinity } = useAccess();
  const [picked, setPicked] = useState<PlanId>("legacy");
  // Quem já tem um plano vê os consoles do maior.
  const plan: PlanId = vyron ? "infinity" : picked;
  const { tint } = PITCH[selected];
  const hasDetails = selected === "vyron" || selected === "comfort" || selected === "mobile";

  const scrollTo = (top: number) =>
    rootRef.current?.closest("main")?.scrollTo({ top, behavior: "smooth" });

  function showDetails() {
    const details = detailsRef.current;
    if (!details) return;
    scrollTo(details.offsetTop);
    // O foco desce junto: teclado e controle continuam a partir dali.
    const title = details.querySelector("h2");
    if (!title) return;
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }

  function pickAndFocus(id: StoreProductId) {
    onSelect(id);
    rootRef.current?.querySelector<HTMLElement>(`#loja-aba-${id}`)?.focus({ preventScroll: true });
  }

  function onKeyDown(event: ReactKeyboardEvent) {
    const at = STORE_ORDER.indexOf(selected);
    const to =
      event.key === "ArrowRight"
        ? at + 1
        : event.key === "ArrowLeft"
          ? at - 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? STORE_ORDER.length - 1
              : at;
    const next = STORE_ORDER[to];
    // Na ponta a seta sobra: o controle vai pro menu do lado.
    if (!next || next === selected) return;
    event.preventDefault();
    pickAndFocus(next);
  }

  function onPointerMove(event: ReactPointerEvent<HTMLElement>) {
    if (event.pointerType === "touch") return;
    const box = event.currentTarget.getBoundingClientRect();
    const style = event.currentTarget.style;
    style.setProperty("--ls-mx", (((event.clientX - box.left) / box.width) * 2 - 1).toFixed(3));
    style.setProperty("--ls-my", (((event.clientY - box.top) / box.height) * 2 - 1).toFixed(3));
  }

  return (
    <div ref={rootRef} className="ls-room" style={{ "--ls-tint": tint } as CSSProperties}>
      <section className="ls-stage" data-pad-top onPointerMove={onPointerMove}>
        <div key={selected} className="ls-view">
          {selected === "vyron" ? (
            <VyronScene key={plan} plan={plan} />
          ) : selected === "comfort" ? (
            <ComfortScene />
          ) : selected === "mobile" ? (
            <MobileScene />
          ) : selected === "vyron-steam" ? (
            <VyronSteamScene />
          ) : (
            <GiftScene image={productOf("licenca").image} from={from} to={giftTo} />
          )}
          <span aria-hidden="true" className="ls-shade" />
        </div>

        <h1 className="ls-title">Loja</h1>
        <div
          key={`${selected}-texto`}
          id="loja-produto"
          role="tabpanel"
          aria-labelledby={`loja-aba-${selected}`}
          className="ls-panel"
        >
          <Copy
            id={selected}
            plan={plan}
            onPlan={setPicked}
            giftTo={giftTo}
            onGiftTo={setGiftTo}
            onSelect={pickAndFocus}
            onDetails={hasDetails ? showDetails : undefined}
          />
        </div>

        <div
          role="tablist"
          aria-label="Produtos da Loja"
          className="ls-shelf"
          onKeyDown={onKeyDown}
        >
          {STORE_ORDER.map((id) => (
            <ShelfTab key={id} id={id} selected={id === selected} onPick={onSelect} />
          ))}
        </div>
      </section>

      {hasDetails && (
        <div ref={detailsRef} className="ls-details">
          {selected === "vyron" ? (
            <section>
              <h2 className="ls-h2">O que vem em cada Vyron</h2>
              <PlanTable owned={infinity ? "infinity" : vyron ? "legacy" : null} />
            </section>
          ) : (
            <>
              {selected === "comfort" ? <ComfortDetails /> : <MobileDetails />}
              <Closing id={selected} />
            </>
          )}
        </div>
      )}
    </div>
  );
}
