import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Check, LoaderCircle, MousePointerClick, Play, Sparkles } from "lucide-react";
import { STARS_COVERS } from "@/components/arena/store/store-expansions";
import { pageHead } from "@/lib/metadata";
import { VYRON_STEAM_PRICE } from "@/lib/vyron-steam";

export const Route = createFileRoute("/vyron-steam")({
  component: VyronSteamPage,
  head: () =>
    pageHead(
      "Vyron Steam",
      "Adicione jogos à sua Steam com um clique. Escolha um jogo e faça o teste.",
    ),
});

const CUSTOM_COVERS = [
  {
    name: "Resident Evil 4 Remake",
    src: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2050650/library_600x900.jpg",
  },
  {
    name: "Hollow Knight",
    src: "https://images.launchbox-app.com/145a5aef-9025-409b-ad53-a881b2435150.jpg",
  },
];

const TEST_GAMES = [
  "Elden Ring",
  "Resident Evil 4 Remake",
  "Cyberpunk 2077",
  "Marvel's Spider-Man 2",
  "Hollow Knight",
  "The Witcher 3: Wild Hunt",
  "God of War: Ragnarök",
  "The Last of Us Part I",
]
  .map((name) => [...CUSTOM_COVERS, ...STARS_COVERS].find((cover) => cover.name === name))
  .filter((cover): cover is NonNullable<typeof cover> => Boolean(cover));

type TestState = "idle" | "adding" | "done";

function VyronSteamPage() {
  const [vslStarted, setVslStarted] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [state, setState] = useState<TestState>("idle");
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  function pick(name: string) {
    if (state === "adding") return;
    setSelected(name);
    setState("idle");
  }

  function addTest() {
    if (!selected || state !== "idle") return;
    setState("adding");
    // Teste simulado: nada é adicionado numa conta Steam de verdade aqui.
    timer.current = window.setTimeout(() => setState("done"), 1400);
  }

  return (
    <div className="relative min-h-full overflow-hidden">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[640px] bg-[radial-gradient(ellipse_at_top,_rgba(124,58,237,0.35),_transparent_65%)]"
        aria-hidden="true"
      />
      <div className="relative mx-auto flex max-w-6xl flex-col gap-10 px-6 pt-10 pb-16">
        <header className="text-center">
          <span className="mb-3 inline-flex items-center gap-2 rounded-full bg-primary/15 px-3 py-1 text-xs font-bold tracking-widest text-violet-300">
            <Sparkles className="size-4" aria-hidden="true" /> NOVO NO VYRON
          </span>
          <h1 className="text-5xl font-black tracking-tight">Vyron Steam</h1>
          <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">
            Jogos na sua Steam com um clique. Assista, escolha um jogo de teste e veja como é
            simples.
          </p>
          <p className="mt-5 flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1">
            <strong className="text-3xl font-black tracking-tight tabular-nums">
              {VYRON_STEAM_PRICE}
            </strong>
            <span className="text-sm text-muted-foreground">Uma vez só · sem mensalidade</span>
          </p>
        </header>

        <section aria-label="Vídeo de apresentação do Vyron Steam">
          <div className="relative mx-auto aspect-video max-w-4xl overflow-hidden rounded-3xl border border-violet-400/25 bg-black/70 shadow-2xl shadow-violet-950/50">
            <div className="absolute inset-0 grid grid-cols-4 opacity-35" aria-hidden="true">
              {TEST_GAMES.slice(0, 4).map((game) => (
                <img
                  key={game.name}
                  src={game.src}
                  alt=""
                  draggable={false}
                  className="h-full w-full object-cover"
                />
              ))}
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/35 to-transparent" />
            <div className="relative flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
              <button
                type="button"
                onClick={() => setVslStarted(true)}
                aria-label="Assistir à apresentação do Vyron Steam"
                className="grid size-20 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-violet-600/40 transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
              >
                <Play className="ml-1 size-9 fill-current" aria-hidden="true" />
              </button>
              <p className="text-xl font-bold">
                {vslStarted ? "O vídeo entra aqui" : "Veja como funciona"}
              </p>
              <p className="max-w-md text-sm text-white/70">
                {vslStarted
                  ? "A apresentação em vídeo do Vyron Steam vai tocar neste espaço."
                  : "Um vídeo curto mostrando o jogo entrando na sua Steam."}
              </p>
            </div>
          </div>
        </section>

        <section aria-labelledby="vyron-steam-teste" className="mx-auto w-full max-w-2xl">
          <div className="text-center">
            <h2 id="vyron-steam-teste" className="text-xl font-extrabold tracking-tight">
              Escolha um jogo dentre esses para fazer o teste
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Toque numa capa e depois em adicionar. É um teste: nada entra numa conta de verdade
              por aqui.
            </p>
          </div>

          <div className="mt-5 grid grid-cols-4 gap-3">
            {TEST_GAMES.map((game) => {
              const active = selected === game.name;
              return (
                <button
                  key={game.name}
                  type="button"
                  onClick={() => pick(game.name)}
                  aria-pressed={active}
                  className={`group overflow-hidden rounded-xl border text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                    active
                      ? "border-primary ring-2 ring-primary/60"
                      : "border-white/10 hover:border-violet-400/50"
                  }`}
                >
                  <span className="relative block aspect-[2/3] overflow-hidden bg-white/5">
                    <img
                      src={game.src}
                      alt={`Capa de ${game.name}`}
                      draggable={false}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                    />
                    {active && (
                      <span className="absolute top-2 right-2 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground">
                        <Check className="size-3" strokeWidth={3} aria-hidden="true" />
                      </span>
                    )}
                  </span>
                  <span className="block truncate bg-card/90 px-2 py-1.5 text-xs font-semibold">
                    {game.name}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex flex-col items-center gap-3 text-center">
            <button
              type="button"
              onClick={addTest}
              disabled={!selected || state !== "idle"}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-7 py-3.5 font-bold text-primary-foreground shadow-lg shadow-violet-600/30 transition enabled:hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {state === "adding" ? (
                <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
              ) : state === "done" ? (
                <Check className="size-5" strokeWidth={3} aria-hidden="true" />
              ) : (
                <MousePointerClick className="size-5" aria-hidden="true" />
              )}
              {state === "adding"
                ? "Adicionando…"
                : state === "done"
                  ? "Teste concluído"
                  : selected
                    ? `Adicionar ${selected} com um clique`
                    : "Escolha um jogo primeiro"}
            </button>
            <p aria-live="polite" className="min-h-5 text-sm text-muted-foreground">
              {state === "done" && selected
                ? `Pronto: no Vyron Steam, ${selected} entraria na sua Steam assim, com um clique.`
                : ""}
            </p>
            <Link
              to="/loja"
              search={{ produto: "vyron-steam" }}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 font-bold text-black transition hover:brightness-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Quero o Vyron Steam · {VYRON_STEAM_PRICE}
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
