import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/meus-jogos")({
  validateSearch: (search: Record<string, unknown>): { demo?: 1 } =>
    search.demo === 1 || search.demo === "1" ? { demo: 1 } : {},
  component: MeusJogosPage,
  head: () =>
    pageHead("Meus jogos", "Acesse seus jogos instalados e continue jogando no Vyron Launcher."),
});

import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Play, Search, Star, Trash2 } from "lucide-react";
import { EmptyState } from "@/components/arena/empty-state";
import {
  demoInstalledGames,
  loadInstalledGames,
  saveInstalledGames,
  type InstalledGame,
} from "@/lib/installed-games";
import { cn } from "@/lib/utils";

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

const STARS = [
  [4, 12, 1, 0.8], [9, 47, 1.5, 0.65], [12, 22, 1, 0.9], [16, 78, 1, 0.6],
  [21, 35, 2, 0.75], [26, 61, 1, 0.85], [31, 8, 1, 0.6], [34, 68, 1.5, 0.7],
  [39, 44, 1, 0.9], [43, 88, 1, 0.65], [47, 27, 1.5, 0.8], [52, 55, 1, 0.6],
  [56, 14, 2, 0.85], [60, 74, 1, 0.75], [64, 39, 1, 0.65], [68, 92, 1.5, 0.7],
  [71, 42, 1, 0.9], [75, 18, 1, 0.6], [79, 63, 2, 0.8], [84, 78, 1, 0.85],
  [88, 31, 1, 0.65], [91, 56, 1.5, 0.75], [93, 30, 1, 0.9], [97, 84, 1, 0.7],
  [5, 85, 1.5, 0.8], [45, 90, 1, 0.65], [18, 5, 1, 0.7], [58, 96, 1, 0.6],
]
  .map(
    ([x, y, r, a]) =>
      `radial-gradient(${r}px ${r}px at ${x}% ${y}%, rgba(255,255,255,${a}) 50%, transparent 51%)`,
  )
  .join(",");

function MeusJogosPage() {
  const { demo } = Route.useSearch();
  const [games, setGames] = useState<InstalledGame[]>([]);
  const [query, setQuery] = useState("");
  const [consoleFilter, setConsoleFilter] = useState("all");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sort, setSort] = useState<"recent" | "az">("recent");
  const [pendingDelete, setPendingDelete] = useState<InstalledGame | null>(null);

  const updateGames = (next: InstalledGame[]) => {
    setGames(next);
    // Demo is only a preview; never overwrite the real installed list with it.
    if (!demo) saveInstalledGames(next);
  };

  const toggleFavorite = (id: string) =>
    updateGames(
      games.map((g) => (g.id === id ? { ...g, favorite: !g.favorite } : g)),
    );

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
    <div
      className="min-h-dvh bg-black px-6 pt-10 pb-16 lg:px-14"
      style={{ backgroundImage: STARS, backgroundSize: "560px 560px" }}
    >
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
                  className="h-24 w-auto shrink-0 rounded-[10px] object-contain"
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
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7">
            {visible.map((g) => (
              <figure key={g.id} className="group min-w-0">
                <div className="relative">
                  <img
                    src={g.cover}
                    alt={g.title}
                    className="h-auto w-full rounded-[10px] object-contain transition duration-200 group-hover:shadow-[0_0_28px_rgba(147,51,234,.65)] group-hover:ring-2 group-hover:ring-violet-400 group-focus-within:ring-2 group-focus-within:ring-violet-400"
                    loading="lazy"
                  />
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 rounded-[10px] bg-gradient-to-b from-black/45 via-transparent to-black/35 opacity-0 transition duration-200 group-hover:opacity-100 group-focus-within:opacity-100"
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
