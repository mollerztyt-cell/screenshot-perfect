import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/meus-jogos")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { demo?: 1; ordenar?: "recentes" | "az" } => ({
    ...(search.demo === 1 || search.demo === "1" ? { demo: 1 as const } : {}),
    ...(search.ordenar === "recentes" || search.ordenar === "az"
      ? { ordenar: search.ordenar }
      : {}),
  }),
  component: MeusJogosPage,
  head: () =>
    pageHead("Meus jogos", "Acesse seus jogos instalados e continue jogando no Vyron Launcher."),
});

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, LayoutGrid, Library, Play, Search, Star, Trash2 } from "lucide-react";
import { EmptyState } from "@/components/arena/empty-state";
import {
  demoInstalledGames,
  loadInstalledGames,
  saveInstalledGames,
  type InstalledGame,
} from "@/lib/installed-games";
import { cn } from "@/lib/utils";
import { DOWNLOAD_GAME_ID, useDownloadCompleted } from "@/lib/download-store";
import {
  chunkShelfRows,
  MY_GAMES_VIEW_STORAGE_KEY,
  parseMyGamesView,
  spinesPerShelf,
  type MyGamesView,
} from "@/lib/my-games-shelf";
import { toast } from "sonner";

function relativePlayed(iso?: string): string {
  if (!iso) return "nunca jogado";
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "agora";
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "ontem";
  return `há ${days} dias`;
}



/**
 * Estante: os jogos em pé, mostrando a lombada. No hover/foco a caixa
 * desliza pra fora e vira, mostrando a capa com as ações.
 */
function GameShelf({
  games,
  justInstalledId,
  onPlay,
  onToggleFavorite,
  onRemove,
}: {
  games: InstalledGame[];
  justInstalledId: string | null;
  onPlay: (g: InstalledGame) => void;
  onToggleFavorite: (id: string) => void;
  onRemove: (g: InstalledGame) => void;
}) {
  const shelfRef = useRef<HTMLDivElement>(null);
  const [perShelf, setPerShelf] = useState(12);

  useEffect(() => {
    const el = shelfRef.current;
    if (!el) return;
    const update = () => setPerShelf(spinesPerShelf(el.clientWidth - 16));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const rows = chunkShelfRows(games, perShelf);

  return (
    <div ref={shelfRef}>
      {rows.map((row, rowIndex) => (
        <div key={rowIndex} className="relative mb-12 last:mb-2">
          <ul className="flex items-end gap-2.5 px-2">
            {row.map((g, index) => {
              const flipLeft = index >= perShelf - 3;
              const justInstalled = g.id === justInstalledId;
              return (
                <li
                  key={g.id}
                  className={cn(
                    "group relative shrink-0 [perspective:700px] hover:z-30 focus-within:z-30",
                    justInstalled && "shelf-drop",
                  )}
                >
                  {justInstalled && (
                    <span className="absolute -top-4 left-1/2 z-40 -translate-x-1/2 rounded-full bg-primary px-2.5 py-1 text-[11px] font-bold whitespace-nowrap text-primary-foreground shadow-lg">
                      Pronto pra jogar
                    </span>
                  )}
                  <button
                    type="button"
                    aria-label={`Jogar ${g.title}`}
                    onClick={() => onPlay(g)}
                    className="relative block h-60 w-14 overflow-hidden rounded-[5px] ring-1 ring-white/15 transition-transform duration-200 group-hover:-translate-y-2.5 group-focus-within:-translate-y-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transform-none motion-reduce:transition-none"
                  >
                    <img
                      src={g.cover}
                      alt=""
                      loading="lazy"
                      className="absolute inset-0 size-full scale-110 object-cover"
                    />
                    <span
                      aria-hidden
                      className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/35 to-black/70"
                    />
                    <span
                      aria-hidden
                      className="absolute inset-0 flex items-center justify-center px-1 py-8"
                    >
                      <span className="max-h-full overflow-hidden text-[13px] font-bold tracking-wide whitespace-nowrap text-white [text-overflow:ellipsis] [writing-mode:vertical-rl]">
                        {g.title}
                      </span>
                    </span>
                    {g.favorite && (
                      <Star
                        aria-hidden
                        className="absolute top-2 left-1/2 size-3.5 -translate-x-1/2 fill-amber-300 text-amber-300 drop-shadow"
                      />
                    )}
                  </button>

                  {/* A caixa virada: capa inteira ao lado da lombada. */}
                  <div
                    className={cn(
                      "pointer-events-none absolute bottom-0 z-30 opacity-0 transition-[opacity,transform] duration-200 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 motion-reduce:transition-none",
                      flipLeft
                        ? "right-full origin-bottom-right pr-2.5 [transform:translateX(10px)_rotateY(24deg)_scale(.96)] group-hover:[transform:none] group-focus-within:[transform:none]"
                        : "left-full origin-bottom-left pl-2.5 [transform:translateX(-10px)_rotateY(-24deg)_scale(.96)] group-hover:[transform:none] group-focus-within:[transform:none]",
                    )}
                  >
                    <div className="relative aspect-[3/4] w-40 overflow-hidden rounded-xl shadow-2xl ring-1 ring-white/20">
                      <img
                        src={g.cover}
                        alt=""
                        loading="lazy"
                        className="absolute inset-0 size-full object-cover"
                      />
                      <div
                        aria-hidden
                        className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent"
                      />
                      <div className="absolute inset-x-0 bottom-0 p-3">
                        <p className="line-clamp-2 text-sm leading-tight font-bold text-white">
                          {g.title}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-white/70">
                          {g.console} · {relativePlayed(g.lastPlayedAt)}
                        </p>
                        <div className="mt-2.5 flex items-center gap-1.5">
                          <button
                            type="button"
                            aria-label={`Jogar ${g.title}`}
                            onClick={() => onPlay(g)}
                            className="grid size-9 place-items-center rounded-full bg-violet-600 transition hover:bg-violet-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                          >
                            <Play className="size-4 fill-white text-white" />
                          </button>
                          <button
                            type="button"
                            aria-label={g.favorite ? `Desfavoritar ${g.title}` : `Favoritar ${g.title}`}
                            aria-pressed={!!g.favorite}
                            onClick={() => onToggleFavorite(g.id)}
                            className="grid size-9 place-items-center rounded-full bg-black/55 text-white transition hover:bg-black/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                          >
                            <Star className={cn("size-4", g.favorite && "fill-amber-300 text-amber-300")} />
                          </button>
                          <button
                            type="button"
                            aria-label={`Remover ${g.title}`}
                            onClick={() => onRemove(g)}
                            className="grid size-9 place-items-center rounded-full bg-black/55 text-white transition hover:bg-black/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          {/* A tábua da prateleira. */}
          <div
            aria-hidden
            className="mt-0 h-3 rounded-[3px] bg-gradient-to-b from-[#3a2c22] via-[#241a13] to-[#120d09] shadow-[0_18px_28px_-12px_rgba(0,0,0,.9)] ring-1 ring-white/5"
          />
        </div>
      ))}
    </div>
  );
}

function MeusJogosPage() {
  const { demo, ordenar } = Route.useSearch();
  const [games, setGames] = useState<InstalledGame[]>([]);
  const [query, setQuery] = useState("");
  const [consoleFilter, setConsoleFilter] = useState("all");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sort, setSort] = useState<"recent" | "az">(ordenar === "az" ? "az" : "recent");
  const [pendingDelete, setPendingDelete] = useState<InstalledGame | null>(null);
  const [view, setView] = useState<MyGamesView>("capas");
  const [justInstalledId, setJustInstalledId] = useState<string | null>(null);
  const downloadCompleted = useDownloadCompleted();

  useEffect(() => {
    try {
      setView(parseMyGamesView(window.localStorage.getItem(MY_GAMES_VIEW_STORAGE_KEY)));
    } catch {
      // Storage indisponível: fica em Capas.
    }
  }, []);

  const changeView = (next: MyGamesView) => {
    setView(next);
    try {
      window.localStorage.setItem(MY_GAMES_VIEW_STORAGE_KEY, next);
    } catch {
      // A escolha vale só nesta visita.
    }
  };

  // Download terminou: a caixa nova entra em Meus jogos e cai na estante
  // com "Pronto pra jogar" (uma vez por sessão do navegador).
  useEffect(() => {
    if (!downloadCompleted || demo) return;
    const fresh = loadInstalledGames();
    if (!fresh.some((g) => g.id === DOWNLOAD_GAME_ID)) return;
    setGames(fresh);
    try {
      const seenKey = `vyron.shelf.download-seen.${DOWNLOAD_GAME_ID}`;
      if (!window.sessionStorage.getItem(seenKey)) {
        window.sessionStorage.setItem(seenKey, "1");
        setJustInstalledId(DOWNLOAD_GAME_ID);
      }
    } catch {
      setJustInstalledId(DOWNLOAD_GAME_ID);
    }
  }, [downloadCompleted, demo]);

  const updateGames = (next: InstalledGame[]) => {
    setGames(next);
    // Demo is only a preview; never overwrite the real installed list with it.
    if (!demo) saveInstalledGames(next);
  };

  const toggleFavorite = (id: string) =>
    updateGames(
      games.map((g) => (g.id === id ? { ...g, favorite: !g.favorite } : g)),
    );

  const playGame = (g: InstalledGame) => {
    // No site ainda não abre o emulador: registra o uso e avisa sem fingir.
    updateGames(
      games.map((x) => (x.id === g.id ? { ...x, lastPlayedAt: new Date().toISOString() } : x)),
    );
    toast.info(`${g.title} abre pelo app Windows do Vyron`, {
      description: "Nesta versão web o jogo ainda não inicia daqui.",
    });
  };

  const removeGame = (id: string) => {
    updateGames(games.filter((g) => g.id !== id));
    setPendingDelete(null);
  };

  useEffect(() => {
    setGames(demo ? demoInstalledGames() : loadInstalledGames());
  }, [demo]);

  const consoles = useMemo(
    () => Array.from(new Set(games.map((g) => g.console))).sort(),
    [games],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = games.filter(
      (g) =>
        (games.length <= 1 || consoleFilter === "all" || g.console === consoleFilter) &&
        (!favoritesOnly || g.favorite) &&
        (!q || g.title.toLowerCase().includes(q)),
    );
    return [...filtered].sort((a, b) =>
      sort === "az"
        ? a.title.localeCompare(b.title)
        : (b.lastPlayedAt ?? "").localeCompare(a.lastPlayedAt ?? ""),
    );
  }, [games, query, consoleFilter, favoritesOnly, sort]);

  const continuePlaying = useMemo(
    () =>
      [...visible]
        .filter((g) => g.lastPlayedAt)
        .sort((a, b) => (b.lastPlayedAt ?? "").localeCompare(a.lastPlayedAt ?? ""))
        .slice(0, 4),
    [visible],
  );

  if (games.length === 0) {
    return (
      <div className="px-6 pt-10 lg:px-40">
        <h1 className="text-3xl font-bold">Meus jogos</h1>
        <EmptyState
          title="Nenhum jogo instalado ainda"
          description="Escolha um console, baixe um jogo e ele aparece aqui, pronto pra jogar com um clique."
          action={{ href: "/consoles", label: "Ir para Consoles" }}
        />
      </div>
    );
  }

  return (
    <div className="min-h-dvh px-6 pt-10 pb-16 lg:px-14">
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="text-4xl font-black tracking-tight">
          Meus jogos{" "}
          <span className="align-super text-base font-semibold text-muted-foreground">
            {games.length}
          </span>
        </h1>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {games.length > 1 && (
          <label className="relative">
            <span className="sr-only">Filtrar por console</span>
            <select
              value={consoleFilter}
              onChange={(e) => setConsoleFilter(e.target.value)}
              className="h-10 appearance-none rounded-xl bg-card pr-9 pl-4 text-sm font-medium focus:ring-2 focus:ring-ring focus:outline-none"
            >
              <option value="all">Todos os consoles</option>
              {consoles.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
          </label>
          )}
          <button
            type="button"
            aria-pressed={favoritesOnly}
            onClick={() => setFavoritesOnly((v) => !v)}
            className={cn(
              "flex h-10 items-center gap-2 rounded-xl bg-card px-4 text-sm font-medium",
              favoritesOnly && "text-amber-300 ring-2 ring-amber-300/60",
            )}
          >
            <Star className={cn("size-4", favoritesOnly && "fill-amber-300")} />
            Favoritos
          </button>
          <label className="relative">
            <span className="sr-only">Buscar jogo</span>
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar"
              className="h-10 w-52 rounded-xl bg-card pr-3 pl-10 text-sm placeholder:text-muted-foreground focus:ring-2 focus:ring-ring focus:outline-none"
            />
          </label>
          <div
            className="flex rounded-xl bg-card p-1 text-sm font-medium"
            role="group"
            aria-label="Como mostrar os jogos"
          >
            {(
              [
                ["capas", "Capas", LayoutGrid],
                ["estante", "Estante", Library],
              ] as const
            ).map(([value, label, Icon]) => (
              <button
                key={value}
                type="button"
                aria-pressed={view === value}
                onClick={() => changeView(value)}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-muted-foreground transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none",
                  view === value && "bg-white/10 text-foreground",
                )}
              >
                <Icon className="size-4" aria-hidden />
                {label}
              </button>
            ))}
          </div>
          <div className="flex rounded-xl bg-card p-1 text-sm font-medium">
            {(
              [
                ["recent", "Recentes"],
                ["az", "A-Z"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={sort === value}
                onClick={() => setSort(value)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-muted-foreground",
                  sort === value && "bg-white/10 text-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {continuePlaying.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-bold">Continue jogando</h2>
          <div className="mt-3 flex flex-wrap gap-4">
            {continuePlaying.map((g) => (
              <div
                key={g.id}
                className="flex w-full max-w-md items-center gap-4 rounded-3xl bg-gradient-to-r from-amber-900/40 via-card to-card p-4"
              >
                <img
                  src={g.cover}
                  alt=""
                  className="h-24 w-[72px] shrink-0 rounded-2xl object-cover"
                  loading="lazy"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-lg font-bold">{g.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {g.console} · {relativePlayed(g.lastPlayedAt)}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={`Jogar ${g.title}`}
                  onClick={() => playGame(g)}
                  className="grid size-14 shrink-0 place-items-center rounded-full bg-violet-600 shadow-[0_0_24px_rgba(124,58,237,.55)] transition hover:bg-violet-500"
                >
                  <Play className="size-6 fill-white text-white" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="mt-10">
        {visible.length === 0 ? (
          <p className="text-muted-foreground">Nenhum jogo encontrado com esses filtros.</p>
        ) : view === "estante" ? (
          <GameShelf
            games={visible}
            justInstalledId={justInstalledId}
            onPlay={playGame}
            onToggleFavorite={toggleFavorite}
            onRemove={setPendingDelete}
          />
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7">
            {visible.map((g) => (
              <figure
                key={g.id}
                className={cn("group min-w-0", g.id === justInstalledId && "shelf-drop")}
              >
                <div className="relative">
                  {g.id === justInstalledId && (
                    <span className="absolute -top-3 left-1/2 z-10 -translate-x-1/2 rounded-full bg-primary px-2.5 py-1 text-[11px] font-bold whitespace-nowrap text-primary-foreground shadow-lg">
                      Pronto pra jogar
                    </span>
                  )}
                  <img
                    src={g.cover}
                    alt={g.title}
                    className="aspect-[3/4] w-full rounded-2xl object-cover transition duration-200 group-hover:shadow-[0_0_28px_rgba(147,51,234,.65)] group-hover:ring-2 group-hover:ring-violet-400 group-focus-within:ring-2 group-focus-within:ring-violet-400"
                    loading="lazy"
                  />
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-b from-black/45 via-transparent to-black/35 opacity-0 transition duration-200 group-hover:opacity-100 group-focus-within:opacity-100"
                  />
                  <button
                    type="button"
                    aria-label={`Remover ${g.title}`}
                    title="Remover"
                    onClick={() => setPendingDelete(g)}
                    className="absolute top-2.5 left-2.5 grid size-8 place-items-center rounded-lg text-white opacity-0 drop-shadow-[0_1px_4px_rgba(0,0,0,.9)] transition duration-200 group-hover:opacity-100 hover:bg-black/45 focus-visible:opacity-100 group-focus-within:opacity-100"
                  >
                    <Trash2 className="size-[18px]" />
                  </button>
                  <button
                    type="button"
                    aria-label={
                      g.favorite
                        ? `Desfavoritar ${g.title}`
                        : `Favoritar ${g.title}`
                    }
                    aria-pressed={!!g.favorite}
                    title={g.favorite ? "Desfavoritar" : "Favoritar"}
                    onClick={() => toggleFavorite(g.id)}
                    className={cn(
                      "absolute top-2.5 right-2.5 grid size-8 place-items-center rounded-lg text-white drop-shadow-[0_1px_4px_rgba(0,0,0,.9)] transition duration-200 hover:bg-black/45 focus-visible:opacity-100 group-focus-within:opacity-100",
                      g.favorite
                        ? "opacity-100"
                        : "opacity-0 group-hover:opacity-100",
                    )}
                  >
                    <Star
                      className={cn(
                        "size-[18px]",
                        g.favorite && "fill-amber-300 text-amber-300",
                      )}
                    />
                  </button>
                  <button
                    type="button"
                    aria-label={`Jogar ${g.title}`}
                    onClick={() => playGame(g)}
                    className="absolute bottom-3 left-3 grid size-11 translate-y-1 place-items-center rounded-full bg-violet-600 opacity-0 shadow-[0_0_24px_rgba(124,58,237,.65)] transition duration-200 group-hover:translate-y-0 group-hover:opacity-100 hover:bg-violet-500 focus-visible:translate-y-0 focus-visible:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100"
                  >
                    <Play className="size-5 fill-white text-white" />
                  </button>
                </div>
                <figcaption className="mt-2 truncate text-sm font-semibold">
                  {g.title}
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </section>

      {pendingDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Remover ${pendingDelete.title}`}
          className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setPendingDelete(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border border-white/10 bg-card p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold">Remover {pendingDelete.title}?</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Ele sai de Meus jogos e deixa de aparecer como instalado neste
              launcher.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                autoFocus
                onClick={() => setPendingDelete(null)}
                className="h-10 rounded-xl bg-white/10 px-4 text-sm font-medium transition hover:bg-white/15"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => removeGame(pendingDelete.id)}
                className="h-10 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white transition hover:bg-red-500"
              >
                Remover
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
