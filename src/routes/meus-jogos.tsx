import { createFileRoute, Link } from "@tanstack/react-router";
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
import {
  DOWNLOAD_COVER,
  DOWNLOAD_GAME_CONSOLE,
  DOWNLOAD_GAME_ID,
  DOWNLOAD_GAME_NAME,
  DOWNLOAD_TOTAL_MB,
  useDownload,
  useDownloadActive,
  useDownloadCompleted,
} from "@/lib/download-store";
import { relativePlayedLabel, shortConsoleName } from "@/lib/home";
import {
  chunkShelfRows,
  consoleBandColor,
  groupGamesByConsole,
  MY_GAMES_VIEW_STORAGE_KEY,
  parseMyGamesView,
  shelfBoardWidth,
  spineBandTextColor,
  spinesPerShelf,
  type MyGamesView,
} from "@/lib/my-games-shelf";
import { toast } from "sonner";

/** Porcentagem do download, igual à barra lateral e à tela Downloads. */
function useDownloadPercent(): { percent: number; paused: boolean } {
  const { downloadedMb, paused } = useDownload();
  return {
    percent: Math.min(100, Math.floor((downloadedMb / DOWNLOAD_TOTAL_MB) * 100)),
    paused,
  };
}

/** Faixa do topo da lombada: cor do console com o nome curto (PS2). */
function SpineBand({ label }: { label: string }) {
  const color = consoleBandColor(label);
  return (
    <span
      aria-hidden
      title={label}
      style={{ backgroundColor: color, color: spineBandTextColor(color) }}
      className={cn(
        "grid h-10 w-full shrink-0 place-items-center px-0.5 text-center font-black tracking-wide",
        label.length > 12
          ? "text-[8px] leading-[1.05]"
          : label.length > 7
            ? "text-[9px] leading-[1.05]"
            : "text-[11px] leading-none",
      )}
    >
      <span className="max-w-full break-words">{label}</span>
    </span>
  );
}

/** Lombada do jogo baixando: escurecida, com a porcentagem, leva a Downloads. */
function DownloadingSpine({ game }: { game: InstalledGame }) {
  const { percent, paused } = useDownloadPercent();
  const label = shortConsoleName(game.console);
  return (
    <Link
      to="/downloads"
      aria-label={`Baixando ${game.title}, ${percent}%. Ver o download`}
      className="relative flex h-60 w-14 flex-col overflow-hidden rounded-[5px] bg-gradient-to-r from-[#101014] via-[#1d1d24] to-[#101014] ring-1 ring-white/15 transition-transform duration-200 group-hover:-translate-y-2.5 group-focus-within:-translate-y-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transform-none motion-reduce:transition-none"
    >
      <SpineBand label={label} />
      <span aria-hidden className="relative flex w-full flex-1 items-center justify-center px-1 py-6 opacity-55">
        <span className="max-h-full overflow-hidden text-[13px] font-bold tracking-wide whitespace-nowrap text-white [text-overflow:ellipsis] [writing-mode:vertical-rl]">
          {game.title}
        </span>
      </span>
      <span
        aria-hidden
        className="absolute inset-x-1 top-1/2 -translate-y-1/2 rounded-lg bg-black/75 px-1 py-1.5 text-center"
      >
        <span className="block text-sm leading-none font-black text-white">{percent}%</span>
        <span className="mt-1 block text-[9px] leading-none font-semibold tracking-wide text-white/70 uppercase">
          {paused ? "Pausado" : "Baixando"}
        </span>
      </span>
    </Link>
  );
}

/** Capa do jogo baixando no modo Capas: escurecida, com a porcentagem. */
function DownloadingCover({ game }: { game: InstalledGame }) {
  const { percent, paused } = useDownloadPercent();
  return (
    <figure className="group min-w-0">
      <Link
        to="/downloads"
        aria-label={`Baixando ${game.title}, ${percent}%. Ver o download`}
        className="relative block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <img
          src={game.cover}
          alt=""
          loading="lazy"
          className="aspect-[3/4] w-full rounded-2xl object-cover brightness-[.45] transition duration-200 group-hover:ring-2 group-hover:ring-violet-400"
        />
        <span
          aria-hidden
          className="absolute inset-0 grid place-items-center text-center"
        >
          <span>
            <span className="block text-3xl font-black text-white drop-shadow">{percent}%</span>
            <span className="mt-1 block text-xs font-semibold tracking-wide text-white/80 uppercase">
              {paused ? "Pausado" : "Baixando"}
            </span>
          </span>
        </span>
        <span aria-hidden className="absolute inset-x-3 bottom-3 h-1.5 overflow-hidden rounded-full bg-white/25">
          <span
            className="block h-full rounded-full bg-primary transition-[width] duration-500 motion-reduce:transition-none"
            style={{ width: `${percent}%` }}
          />
        </span>
      </Link>
      <figcaption className="mt-2 truncate text-sm font-semibold">{game.title}</figcaption>
      <p className="truncate text-sm text-muted-foreground">
        {shortConsoleName(game.console)} · {paused ? "download pausado" : "baixando"}
      </p>
    </figure>
  );
}

/**
 * Estante: uma prateleira por console, com os jogos em pé mostrando a
 * lombada de caixa de verdade (faixa do console, fundo escuro, título
 * na vertical). No hover/foco a caixa desliza pra fora e vira,
 * mostrando a capa com as ações.
 */
function GameShelf({
  games,
  downloading,
  justInstalledId,
  onPlay,
  onToggleFavorite,
  onRemove,
}: {
  games: InstalledGame[];
  downloading: boolean;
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

  const shelves = groupGamesByConsole(games);

  return (
    <div ref={shelfRef} className="flex flex-wrap items-start gap-x-10 gap-y-10">
      {shelves.map((shelf) => {
        const rows = chunkShelfRows(shelf.games, perShelf);
        const widest = Math.min(shelf.games.length, perShelf);
        const installedCount = shelf.games.filter(
          (g) => !(downloading && g.id === DOWNLOAD_GAME_ID),
        ).length;
        const downloadingHere = shelf.games.length - installedCount;
        return (
          <section
            key={shelf.label}
            aria-label={`Prateleira ${shelf.label}`}
            className="max-w-full"
            style={{ width: shelfBoardWidth(widest) }}
          >
            <h2 className="mb-3 flex items-baseline gap-2 text-lg font-bold">
              {shelf.label}
              <span className="text-sm font-semibold text-muted-foreground">
                {installedCount > 0
                  ? `${installedCount} ${installedCount === 1 ? "jogo" : "jogos"}`
                  : "baixando"}
                {installedCount > 0 && downloadingHere > 0 ? " · 1 baixando" : ""}
              </span>
            </h2>
            {rows.map((row, rowIndex) => (
              <div
                key={rowIndex}
                className="relative mb-8 last:mb-2"
                style={{ width: shelfBoardWidth(row.length), maxWidth: "100%" }}
              >
                <ul className="flex items-end gap-2.5 px-2">
                  {row.map((g, index) => {
                    const boardWidth = shelfBoardWidth(row.length);
                    const remaining = boardWidth - (index * 66 + 56 + 8);
                    const flipLeft = remaining < 176;
                    const justInstalled = g.id === justInstalledId;
                    const isDownloading = downloading && g.id === DOWNLOAD_GAME_ID;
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
                        {isDownloading ? (
                          <DownloadingSpine game={g} />
                        ) : (
                          <>
                            <button
                              type="button"
                              aria-label={`Jogar ${g.title}`}
                              onClick={() => onPlay(g)}
                              className="relative flex h-60 w-14 flex-col overflow-hidden rounded-[5px] bg-gradient-to-r from-[#101014] via-[#23232c] to-[#101014] ring-1 ring-white/15 transition-transform duration-200 group-hover:-translate-y-2.5 group-focus-within:-translate-y-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transform-none motion-reduce:transition-none"
                            >
                              <SpineBand label={shelf.label} />
                              <span
                                aria-hidden
                                className="relative flex w-full flex-1 items-center justify-center px-1 py-6"
                              >
                                <span className="max-h-full overflow-hidden text-[13px] font-bold tracking-wide whitespace-nowrap text-white [text-overflow:ellipsis] [writing-mode:vertical-rl]">
                                  {g.title}
                                </span>
                              </span>
                              {g.favorite && (
                                <Star
                                  aria-hidden
                                  className="absolute bottom-2 left-1/2 size-3.5 -translate-x-1/2 fill-amber-300 text-amber-300 drop-shadow"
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
                                    {g.console} · {relativePlayedLabel(g.lastPlayedAt)}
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
                          </>
                        )}
                      </li>
                    );
                  })}
                </ul>
                {/* A tábua da prateleira, só da largura dos jogos dela. */}
                <div
                  aria-hidden
                  className="mt-0 h-3 rounded-[3px] bg-gradient-to-b from-[#3a2c22] via-[#241a13] to-[#120d09] shadow-[0_18px_28px_-12px_rgba(0,0,0,.9)] ring-1 ring-white/5"
                />
              </div>
            ))}
          </section>
        );
      })}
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
  const [view, setView] = useState<MyGamesView>("estante");
  const [justInstalledId, setJustInstalledId] = useState<string | null>(null);
  const downloadCompleted = useDownloadCompleted();
  const downloadActive = useDownloadActive();

  useEffect(() => {
    try {
      setView(parseMyGamesView(window.localStorage.getItem(MY_GAMES_VIEW_STORAGE_KEY)));
    } catch {
      // Storage indisponível: fica na Estante, o padrão.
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

  // O jogo baixando aparece nos dois modos (escurecido, com a
  // porcentagem), respeitando os filtros da tela. Ao terminar ele
  // entra em Meus jogos de verdade e o aviso "Pronto pra jogar" assume.
  const downloadingGame: InstalledGame = {
    id: DOWNLOAD_GAME_ID,
    title: DOWNLOAD_GAME_NAME,
    console: DOWNLOAD_GAME_CONSOLE,
    cover: DOWNLOAD_COVER,
  };
  const queryText = query.trim().toLowerCase();
  const showDownloading =
    downloadActive &&
    !demo &&
    !games.some((g) => g.id === DOWNLOAD_GAME_ID) &&
    !favoritesOnly &&
    (games.length <= 1 ||
      consoleFilter === "all" ||
      shortConsoleName(consoleFilter) === shortConsoleName(DOWNLOAD_GAME_CONSOLE)) &&
    (!queryText || DOWNLOAD_GAME_NAME.toLowerCase().includes(queryText));
  const visibleAll = showDownloading ? [downloadingGame, ...visible] : visible;

  if (games.length === 0 && !showDownloading) {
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

      <section className="mt-10">
        {visibleAll.length === 0 ? (
          <p className="text-muted-foreground">Nenhum jogo encontrado com esses filtros.</p>
        ) : view === "estante" ? (
          <GameShelf
            games={visibleAll}
            downloading={showDownloading}
            justInstalledId={justInstalledId}
            onPlay={playGame}
            onToggleFavorite={toggleFavorite}
            onRemove={setPendingDelete}
          />
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7">
            {visibleAll.map((g) =>
              showDownloading && g.id === DOWNLOAD_GAME_ID ? (
                <DownloadingCover key={g.id} game={g} />
              ) : (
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
                <p className="truncate text-sm text-muted-foreground">
                  {relativePlayedLabel(g.lastPlayedAt)} · {g.playMinutes ?? 0} min jogados
                </p>
              </figure>
              ),
            )}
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
