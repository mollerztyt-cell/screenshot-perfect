import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, CloudOff, Play, Smartphone, Zap } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import Image from "@/components/arena/image";
import {
  gameplayFor,
  warmPhoneGameplay,
  type Gameplay,
} from "@/components/arena/mobile/phone-gameplay";
import { PhoneInHands } from "@/components/arena/mobile/phone-in-hands";
import { hideBroken, roomArt } from "@/components/arena/multiplayer/living-room";
import { loadInstalledGames, type InstalledGame } from "@/lib/installed-games";
import { pageHead } from "@/lib/metadata";
import { useComfort } from "@/lib/comfort";
import { useAdminContent, videoUrl } from "@/lib/admin-content";
import {
  celularStoreProduct,
  formatPriceCents,
  mobileComfortCombo,
  mobileComfortSeparatePrice,
  priceToCents,
  shouldOfferMobileComfortCombo,
  storeProducts,
} from "@/lib/store-products";

// O vídeo do tutorial vem do painel admin; sem link lá, o botão some.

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
      const finder = (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7);
      if (finder) {
        const fx = x < 7 ? x : x - (size - 7);
        const fy = y < 7 ? y : y - (size - 7);
        modules.push(
          fx === 0 ||
            fx === 6 ||
            fy === 0 ||
            fy === 6 ||
            (fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4),
        );
      } else {
        modules.push((x * 31 + y * 17 + x * y * 7) % 11 < 5);
      }
    }
  }
  return (
    <svg
      viewBox={`-2 -2 ${size + 4} ${size + 4}`}
      role="img"
      aria-label="QR code de exemplo"
      className="cl-qr"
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
      {owned && (
        <Check className="size-4 shrink-0 text-emerald-400" strokeWidth={3} aria-hidden="true" />
      )}
      <span>
        <strong className="font-bold text-white">{name}</strong>{" "}
        <span className="text-muted-foreground">{owned ? "Você já tem" : price}</span>
      </span>
    </span>
  );
}

export const Route = createFileRoute("/celular")({
  component: CelularPage,
  head: () => ({
    ...pageHead(
      "Jogar no celular",
      "Leve os jogos do seu PC para o celular Android com o Vyron Mobile.",
    ),
    // Sem preconnect: os vídeos de gameplay são recortes embutidos no
    // próprio app (src/lib/phone-video-*), não vêm mais de fora.
  }),
});

const STEPS = [
  {
    title: "Aponte pro código",
    description: "Baixe o Vyron Mobile no Android e leia o código na tela do PC. Leva 2 minutos.",
  },
  {
    title: "Fique na mesma rede",
    description: "PC e celular no mesmo Wi‑Fi, em qualquer canto da casa. O de 5 GHz é o melhor.",
  },
  {
    title: "Jogue do seu jeito",
    description: "Pelo toque ou com um controle Bluetooth.",
  },
];

type RecentGame = InstalledGame & { image: string; gameplay: Gameplay | undefined };
type ShowcaseGame = Pick<RecentGame, "id" | "title" | "cover" | "image" | "gameplay">;

/**
 * Vitrine da tela de venda: os vídeos aparecem mesmo numa instalação nova,
 * sem depender de jogo instalado/semeado. É só demonstração visual — estes
 * jogos não entram em Meus jogos nem fingem uma conexão com o celular.
 */
const SHOWCASE_GAMES: ShowcaseGame[] = [
  {
    id: "resident-evil-4-ps2",
    title: "Resident Evil 4",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big_2x/co2wki.jpg",
    image:
      "https://media.rawg.io/media/resize/1280/-/games/fee/fee0100afd87b52bfbd33e26689fa26c.jpg",
    gameplay: gameplayFor("resident-evil-4-ps2"),
  },
  {
    id: "god-of-war-ii-ps2",
    title: "God of War II",
    cover:
      "https://raw.githubusercontent.com/libretro-thumbnails/Sony_-_PlayStation_2/master/Named_Boxarts/God%20of%20War%20II%20%28USA%29.png",
    image: "https://media.rawg.io/media/games/615/615e9fc0a325e0d87b84dad029b8b7b9.jpg",
    gameplay: gameplayFor("god-of-war-ii-ps2"),
  },
  {
    id: "example-the-warriors-ps2",
    title: "The Warriors",
    cover: "https://images.launchbox-app.com/bb31d8db-eba5-4d54-b0d4-1b15bb6c2c44.jpg",
    image:
      "https://media.rawg.io/media/resize/1280/-/games/4db/4dbd2ee4f8be8ef3bb25583d6d02a7a3.jpg",
    gameplay: gameplayFor("example-the-warriors-ps2"),
  },
];

function showcaseGames(games: RecentGame[]): ShowcaseGame[] {
  const seen = new Set<string>();
  return [...games.filter((game) => game.gameplay), ...SHOWCASE_GAMES]
    .filter((game) => {
      if (seen.has(game.id)) return false;
      seen.add(game.id);
      return true;
    })
    .slice(0, 3);
}

/** Os últimos jogos da pessoa que têm arte deitada pra encher a tela. */
function useRecentGames(): Array<RecentGame> {
  const [games, setGames] = useState<Array<RecentGame>>([]);
  useEffect(() => {
    setGames(
      loadInstalledGames()
        .slice()
        .sort((a, b) => (b.lastPlayedAt ?? "").localeCompare(a.lastPlayedAt ?? ""))
        .flatMap((game) => {
          const image = roomArt(game).wide;
          return image ? [{ ...game, image, gameplay: gameplayFor(game.id) }] : [];
        })
        .slice(0, 3),
    );
  }, []);
  return games;
}

function BetaTag() {
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-gold/10 px-3 py-1.5 text-[13px] font-bold text-gold ring-1 ring-gold/35">
      Beta no Android
    </span>
  );
}

function CelularPage() {
  const tutorialVideoSrc = videoUrl(useAdminContent(), "tutorial-celular") || null;
  const hasComfort = useComfort();
  const hasMobile = useOwnedMobile();
  const hasBoth = hasComfort && hasMobile;
  const games = useRecentGames();
  const [pickedId, setPickedId] = useState<string | null>(null);
  // Simulação: a conexão de verdade entra na fase do app.
  const [connected, setConnected] = useState(false);
  const picked =
    games.find((game) => game.id === pickedId) ??
    // Começa pelo que tem vídeo: a mão já aparece jogando.
    games.find((game) => game.gameplay) ??
    games[0] ??
    null;
  const showcase = showcaseGames(games);
  const pickedShowcase =
    showcase.find((game) => game.id === pickedId) ?? showcase[0] ?? null;
  const waiting = hasBoth && !connected;
  // Conectou: teclado e controle já caem no jogo que está no celular.
  const gamesRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!connected) return;
    gamesRef.current
      ?.querySelector<HTMLElement>('[aria-pressed="true"]')
      ?.focus({ preventScroll: true });
  }, [connected]);

  return (
    <section className="cl-page">
      <div className="cl-inner">
        {tutorialVideoSrc && (
          <div className="relative z-20 mb-2 flex items-center">
            <Dialog>
              <DialogTrigger asChild>
                <button
                  type="button"
                  className="inline-flex shrink-0 items-center gap-2 rounded-full border border-white/10 bg-card/75 py-1 pr-3 pl-1 text-sm font-semibold text-foreground transition-colors hover:border-primary/50 hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-white shadow-sm shadow-primary/30">
                    <Play
                      className="ml-0.5 size-3.5 fill-current"
                      strokeWidth={0}
                      aria-hidden="true"
                    />
                  </span>
                  <span>Tutorial</span>
                </button>
              </DialogTrigger>
              <DialogContent className="w-[calc(100%-2rem)] max-w-[1040px] gap-4 rounded-3xl border-white/10 bg-[#0c0c0e] p-4 sm:p-6">
                <DialogTitle className="pr-8 text-xl font-bold">Como jogar no celular</DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Veja como conectar seu celular ao Vyron.
                </DialogDescription>
                <video
                  src={tutorialVideoSrc}
                  controls
                  playsInline
                  className="aspect-video max-h-[75dvh] w-full rounded-xl bg-black"
                />
              </DialogContent>
            </Dialog>
          </div>
        )}
        <div className="cl-hero">
          <div className="cl-copy">
            {!hasBoth ? (
              <>
                <BetaTag />
                <h1 className="vyron-mobile-sale-title mt-6 font-bold tracking-tight">
                  Seu PC inteiro{" "}
                  <span className="vyron-mobile-sale-accent block">na palma da mão.</span>
                </h1>
                <p className="mt-5 max-w-[30rem] text-base leading-relaxed text-muted-foreground sm:text-lg">
                  Jogue seus jogos de PC no Android, de qualquer lugar da casa, com os mesmos saves.
                </p>
                <div className="mt-7 flex w-full flex-col items-start gap-3">
                  <Link
                    to="/loja"
                    search={{ produto: celularStoreProduct(hasMobile, hasComfort) ?? "mobile" }}
                    data-pad-first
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
                  <div
                    id="mobile-requirements"
                    className="text-sm leading-relaxed text-muted-foreground"
                  >
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <RequirementItem name="Vyron Mobile" price={mobilePrice} owned={hasMobile} />
                      <span aria-hidden="true">+</span>
                      <RequirementItem
                        name="Vyron Comfort"
                        price={comfortPrice}
                        owned={hasComfort}
                      />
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
                            <strong className="font-bold text-white">
                              {mobileComfortCombo.price}
                            </strong>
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
              </>
            ) : !connected ? (
              <>
                <BetaTag />
                <h1 className="vyron-mobile-sale-title mt-6 font-bold tracking-tight">
                  Conecte <span className="vyron-mobile-sale-accent block">seu celular.</span>
                </h1>
                <div className="cl-pair">
                  <ExampleQrCode />
                  <ol>
                    <li>
                      <span className="cl-number">1</span> Abra o Vyron Mobile no Android
                    </li>
                    <li>
                      <span className="cl-number">2</span> Aponte a câmera pro código
                    </li>
                    <li>
                      <span className="cl-number">3</span> Escolha o jogo e continue
                    </li>
                  </ol>
                </div>
                <p className="mt-5 text-[15px] text-muted-foreground">
                  Sem câmera? Digite <strong className="cl-code">482913</strong>
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    data-pad-first
                    onClick={() => setConnected(true)}
                    className="cl-quiet"
                  >
                    <Smartphone className="size-4" aria-hidden="true" />
                    Simular conexão
                  </button>
                  <span className="text-[13px] text-muted-foreground">
                    Código de exemplo: o de verdade vem com o app.
                  </span>
                </div>
              </>
            ) : (
              <>
                <p
                  role="status"
                  className="inline-flex items-center gap-2 text-[15px] font-bold text-emerald-300"
                >
                  <span className="size-2 rounded-full bg-emerald-400" aria-hidden="true" />
                  Celular conectado
                </p>
                <h1 className="vyron-mobile-sale-title mt-4 font-bold tracking-tight">
                  Continue <span className="vyron-mobile-sale-accent block">no celular.</span>
                </h1>
                {games.length > 0 ? (
                  <div
                    ref={gamesRef}
                    role="group"
                    aria-label="Jogo no celular"
                    className="cl-games"
                  >
                    {games.map((game) => {
                      const on = game.id === picked?.id;
                      return (
                        <button
                          key={game.id}
                          type="button"
                          aria-pressed={on}
                          {...(on ? { "data-pad-first": true } : {})}
                          onClick={() => setPickedId(game.id)}
                          onPointerEnter={() => warmPhoneGameplay(game.gameplay)}
                          onFocus={() => warmPhoneGameplay(game.gameplay)}
                          className="cl-row"
                        >
                          <Image
                            src={game.cover}
                            cover
                            alt=""
                            className="cl-row-cover"
                            onError={hideBroken}
                          />
                          <span className="min-w-0">
                            <span className="block truncate text-base font-bold">{game.title}</span>
                            <span className="block truncate text-[13px] text-white/60">
                              {game.console}
                            </span>
                          </span>
                          <span className="cl-row-state">
                            {on ? (
                              <>
                                <Smartphone className="size-4" aria-hidden="true" /> No celular
                              </>
                            ) : (
                              "Passar"
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="mt-5 max-w-[30rem] text-lg leading-relaxed text-muted-foreground">
                    Instale um jogo no PC e ele aparece aqui pra continuar no celular.
                  </p>
                )}
                <button type="button" onClick={() => setConnected(false)} className="cl-quiet mt-5">
                  Desconectar
                </button>
              </>
            )}
          </div>

          <PhoneInHands
            game={waiting ? null : connected ? picked : pickedShowcase}
            emptyText={connected ? "Nenhum jogo ainda" : "Esperando o código"}
            chips={
              !hasBoth && (
                <>
                  <span className="cl-chip cl-chip-download">
                    <CloudOff aria-hidden="true" /> sem baixar jogos
                  </span>
                  <span className="cl-chip cl-chip-fps">
                    <Zap aria-hidden="true" /> até 1080p · 60fps
                  </span>
                </>
              )
            }
          >
            {!hasBoth && showcase.length > 1 && (
              <>
                <p id="cl-covers-title">Veja jogando</p>
                <div role="group" aria-labelledby="cl-covers-title" className="cl-covers">
                  {showcase.map((game) => (
                    <button
                      key={game.id}
                      type="button"
                      aria-label={game.title}
                      aria-pressed={game.id === pickedShowcase?.id}
                      onClick={() => setPickedId(game.id)}
                      onPointerEnter={() => warmPhoneGameplay(game.gameplay)}
                      onFocus={() => warmPhoneGameplay(game.gameplay)}
                      className="cl-cover"
                    >
                      <Image
                        src={game.cover}
                        cover
                        alt=""
                        className="size-full object-cover"
                        onError={hideBroken}
                      />
                    </button>
                  ))}
                </div>
              </>
            )}
          </PhoneInHands>
        </div>

        {!hasBoth && (
          <ol aria-label="Como funciona o Vyron Mobile" className="cl-steps">
            {STEPS.map((step, index) => (
              <li key={step.title} className="cl-step">
                <h2>
                  <span className="cl-number">{index + 1}</span> {step.title}
                </h2>
                <p>{step.description}</p>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
