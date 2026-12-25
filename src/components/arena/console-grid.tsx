"use client";

import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ChevronDown, Cpu, Download, Gamepad2, GalleryHorizontalEnd, HardDrive, Heart, Info, LayoutGrid, MemoryStick, Minus, Monitor, Plus, Search, Sparkles, X } from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import { toast } from "sonner";
import { getDownloadError, startDownload } from "@/lib/download-store";
import Image from "@/components/arena/image";
import { switchBanner } from "@/lib/switch-banner";
import { filterSearchGames } from "@/lib/big-picture";
import { consoles, consoleLibraries, type ConsoleLogo, type Game } from "@/lib/data";
import { consoleLogos } from "@/lib/console-logos";
import {
  consoleMatchesSearch,
  eraVisibleItems,
  groupConsolesByEra,
  isHeartConsole,
  searchTextMatches,
  type ConsoleEra,
} from "@/lib/console-timeline";
import { useProfileIdentity } from "@/lib/profile";
import {
  ConsoleLight,
  ConsoleTitleMark,
  CoverCase,
  consoleSinceLabel,
} from "@/components/arena/moments/moments";
import { AddGame } from "@/components/arena/access/access";
import { planName } from "@/components/arena/access/plans";
import { ConsoleShowroom } from "@/components/arena/consoles/console-showroom";
import { cn } from "@/lib/utils";
import { getCachedMetadata, getManualMetadata, useFilledMetadata } from "@/lib/metadata-fill";

const styleClass: Record<NonNullable<ConsoleLogo["style"]> | "default", string> = {
  default: "font-bold tracking-tight",
  italic: "font-black italic tracking-tighter",
  wide: "font-light tracking-[0.25em]",
  serif: "font-semibold tracking-wide [font-family:Georgia,serif]",
  tight: "font-black tracking-tighter",
  outline: "font-black tracking-widest",
};

function ConsoleMark({ console: c, eager }: { console: ConsoleLogo; eager: boolean }) {
  const logo = consoleLogos[c.name];
  const [failed, setFailed] = useState(false);

  if (!logo || failed) {
    return (
      <span
        aria-hidden="true"
        className={cn("relative text-center text-xl leading-tight", styleClass[c.style ?? "default"])}
        style={{ color: c.color }}
      >
        {c.name}
      </span>
    );
  }

  return (
    <img
      src={logo.src}
      alt=""
      width={176}
      height={96}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      onError={() => setFailed(true)}
      className="relative h-full w-full object-contain"
    />
  );
}

const ConsoleTile = memo(function ConsoleTile({
  console: c,
  eager,
  heart = false,
  onOpen,
}: {
  console: ConsoleLogo;
  eager: boolean;
  /** Console escolhido no perfil: só um coração pequeno no canto. */
  heart?: boolean;
  onOpen: (name: string, opener: HTMLElement) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [keyboardFocused, setKeyboardFocused] = useState(false);
  const [pressed, setPressed] = useState(false);
  const active = hovered || keyboardFocused;
  const scale = active ? (pressed ? 1.15 : 1.36) : 1;

  return (
    <li
      className={cn("console-tile-cell h-40 min-w-0", !consoleLogos[c.name]?.blend && "console-tile")}
      data-console-active={active ? "true" : "false"}
    >
      <button
        type="button"
        id={c.name === "SWITCH 2" ? "switch-2-tile" : undefined}
        aria-label={heart ? `${c.name}, seu console do coração` : c.name}
        onClick={(event) => onOpen(c.name, event.currentTarget)}
        className={cn(
          "console-tile-button group relative flex h-full w-full items-center justify-center rounded-3xl px-2 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary",
        )}
        style={{ ["--console-glow" as string]: c.color }}
        onPointerEnter={(event) => {
          if (event.pointerType !== "touch") setHovered(true);
          // Mouse em cima já traz o catálogo: o clique abre na hora.
          void consoleLibraries[c.name]?.load().catch(() => {});
        }}
        onPointerLeave={() => {
          setHovered(false);
          setPressed(false);
        }}
        onPointerCancel={() => {
          setHovered(false);
          setPressed(false);
        }}
        onPointerDown={(event) => {
          if (event.pointerType !== "touch") setPressed(true);
        }}
        onPointerUp={() => setPressed(false)}
        onFocus={(event) => setKeyboardFocused(event.currentTarget.matches(":focus-visible"))}
        onBlur={() => {
          setKeyboardFocused(false);
          setPressed(false);
        }}
      >
        <span
          className="console-tile-glow pointer-events-none absolute inset-2 rounded-full"
          aria-hidden="true"
        />
        {heart && (
          <Heart
            className="pointer-events-none absolute top-3 right-3 size-4 fill-primary text-primary"
            aria-hidden="true"
          />
        )}
        <span
          className={cn(
            "console-mark pointer-events-none relative flex h-24 w-44 max-w-[88%] items-center justify-center",
            consoleLogos[c.name]?.blend && "mix-blend-screen",
          )}
          style={{
            transform: `translate3d(0, ${active ? (pressed ? -2 : -6) : 0}px, 0) scale(${scale})`,
          }}
        >
          <ConsoleMark console={c} eager={eager} />
        </span>
      </button>
    </li>
  );
});

const ConsoleTiles = memo(function ConsoleTiles({
  items,
  heartConsole,
  eagerFirst = false,
  onOpen,
}: {
  items: ConsoleLogo[];
  heartConsole: string;
  eagerFirst?: boolean;
  onOpen: (name: string, opener: HTMLElement) => void;
}) {
  return (
    <ul className="grid grid-cols-2 gap-x-6 sm:grid-cols-3 xl:grid-cols-6">
      {items.map((c, index) => (
        <ConsoleTile
          key={c.name}
          console={c}
          eager={eagerFirst && index < 6}
          heart={isHeartConsole(c.name, heartConsole)}
          onOpen={onOpen}
        />
      ))}
    </ul>
  );
});

type SearchGame = Game & { console: string; consoleName: string };

/**
 * Catálogos de todos os consoles, carregados só na primeira busca de
 * jogo e guardados em memória: digitar nunca espera o carregamento,
 * e voltar à tela não carrega tudo de novo. Se algum catálogo falhar
 * (ex.: chunk antigo depois de um deploy), a busca mostra o que veio
 * mas tenta de novo na próxima busca — nada fica faltando pra sempre.
 */
type AllGamesResult = { games: SearchGame[]; failed: number };
let allGamesCache: Promise<AllGamesResult> | null = null;
let allGamesComplete: SearchGame[] | null = null;
function loadAllGames(): Promise<AllGamesResult> {
  allGamesCache ??= Promise.allSettled(
    Object.entries(consoleLibraries).map(async ([name, def]) => {
      const games = await def.load();
      return games.map((g): SearchGame => ({ ...g, console: def.title, consoleName: name }));
    }),
  ).then((loaded) => {
    const games = loaded.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
    const failed = loaded.filter((r) => r.status === "rejected").length;
    if (failed === 0) allGamesComplete = games;
    else allGamesCache = null;
    return { games, failed };
  });
  return allGamesCache;
}

/** Vitrine (padrão) ou a parede com todas as logos: fica a última usada. */
type ConsoleView = "vitrine" | "todos";
const VIEW_KEY = "vyron-consoles-view";
function readView(): ConsoleView {
  try {
    return localStorage.getItem(VIEW_KEY) === "todos" ? "todos" : "vitrine";
  } catch {
    return "vitrine";
  }
}
/** Voltou pra aba: a vitrine abre no console em que a pessoa estava. */
let lastShowroomConsole: string | null = null;

export function ConsoleGrid({
  initialConsole,
  initialGameId,
  onLibraryClose,
}: {
  /** Console vindo da URL (clique num jogo do Início). */
  initialConsole?: string;
  initialGameId?: string;
  onLibraryClose?: () => void;
} = {}) {
  const [query, setQuery] = useState("");
  const [library, setLibrary] = useState<{ name: string; gameId?: string } | null>(() =>
    initialConsole && consoleLibraries[initialConsole]
      ? { name: initialConsole, gameId: initialGameId }
      : null,
  );
  const [expandedEras, setExpandedEras] = useState<ReadonlySet<ConsoleEra["id"]>>(new Set());
  const [activeEra, setActiveEra] = useState<ConsoleEra["id"] | null>("de-2010-pra-ca");
  const [allGames, setAllGames] = useState<SearchGame[] | null>(() => allGamesComplete);
  const [gamesIncomplete, setGamesIncomplete] = useState(false);
  const [gamesLoading, setGamesLoading] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  // Quem abriu a biblioteca (tile do console ou jogo da busca): o foco
  // volta pra ele ao fechar, não pra um tile fixo.
  const openerRef = useRef<HTMLElement | null>(null);
  // Busca que já tentou carregar os catálogos e falhou: só tenta de
  // novo quando a busca muda, pra não entrar em loop de recarregar.
  const gamesAttemptRef = useRef<string | null>(null);
  const savedScrollRef = useRef<number | null>(null);
  const identity = useProfileIdentity();
  const deferredQuery = useDeferredValue(query);
  const searching = query.trim().length > 0;
  const searchingGames = deferredQuery.trim().length >= 2;

  const eras = useMemo(() => groupConsolesByEra(consoles), []);
  const orderedConsoles = useMemo(() => eras.flatMap((era) => era.items), [eras]);

  // null até ler o navegador: o servidor não sabe a escolha da pessoa.
  const [view, setView] = useState<ConsoleView | null>(null);
  const [picked, setPicked] = useState<string | null>(initialConsole ?? lastShowroomConsole);
  useEffect(() => setView(readView()), []);
  const changeView = useCallback((next: ConsoleView) => {
    setView(next);
    try {
      localStorage.setItem(VIEW_KEY, next);
    } catch {
      /* sem armazenamento: vale só pra esta visita */
    }
  }, []);
  // Primeira visita: abre no console do coração.
  const focusIndex = Math.max(
    0,
    orderedConsoles.findIndex((c) =>
      picked ? c.name === picked : isHeartConsole(c.name, identity.console),
    ),
  );
  const focusConsole = useCallback(
    (index: number) => {
      const name = orderedConsoles[index]?.name ?? null;
      lastShowroomConsole = name;
      setPicked(name);
    },
    [orderedConsoles],
  );
  const showroom = view === "vitrine" && !searching;
  const focusName = orderedConsoles[focusIndex]?.name;
  const currentEra = showroom
    ? eras.find((era) => era.items.some((c) => c.name === focusName))?.id
    : null;
  const matchedConsoles = useMemo(
    () =>
      orderedConsoles.filter((c) =>
        consoleMatchesSearch(c.name, consoleLibraries[c.name]?.title, deferredQuery),
      ),
    [orderedConsoles, deferredQuery],
  );
  // Um a mais que o exibido, só pra saber se o total passa de 24.
  const matchedGames = useMemo(
    () => (allGames && searchingGames ? filterSearchGames(allGames, deferredQuery, 25) : []),
    [allGames, deferredQuery, searchingGames],
  );
  const shownGames = matchedGames.slice(0, 24);

  const openConsole = useCallback((name: string, opener: HTMLElement) => {
    if (!consoleLibraries[name]) {
      toast(name, { description: "Biblioteca desse console ainda em montagem.", id: name });
      return;
    }
    openerRef.current = opener;
    setLibrary({ name });
  }, []);
  const openGame = useCallback((game: SearchGame, opener: HTMLElement) => {
    openerRef.current = opener;
    setLibrary({ name: game.consoleName, gameId: game.id });
  }, []);

  const openClassic = useCallback((name: string, gameId: string, opener: HTMLElement) => {
    openerRef.current = opener;
    setLibrary({ name, gameId });
  }, []);

  // Primeira busca com 2+ letras carrega os catálogos (sem travar a
  // digitação). Se algum catálogo falhar, a próxima busca tenta de novo.
  useEffect(() => {
    if (!searchingGames) {
      gamesAttemptRef.current = null;
      return;
    }
    if (allGames && !gamesIncomplete) return;
    if (gamesAttemptRef.current === deferredQuery) return;
    gamesAttemptRef.current = deferredQuery;
    let alive = true;
    setGamesLoading(true);
    loadAllGames()
      .then(({ games, failed }) => {
        if (!alive) return;
        if (games.length > 0) setAllGames(games);
        setGamesIncomplete(failed > 0);
        if (failed === 0) gamesAttemptRef.current = null;
      })
      .catch(() => {
        if (alive) setGamesIncomplete(true);
      })
      .finally(() => {
        if (alive) setGamesLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [searchingGames, allGames, gamesIncomplete, deferredQuery]);

  // Limpar a busca volta pra onde a tela estava.
  const wasSearchingRef = useRef(false);
  useEffect(() => {
    if (!searching && wasSearchingRef.current && savedScrollRef.current !== null) {
      const main = rootRef.current?.closest<HTMLElement>("main");
      const target = savedScrollRef.current;
      savedScrollRef.current = null;
      requestAnimationFrame(() => {
        if (main) main.scrollTop = target;
      });
    }
    wasSearchingRef.current = searching;
  }, [searching]);

  // Botão da época visível fica marcado.
  useEffect(() => {
    if (searching || view !== "todos") return;
    const headings = eras
      .map((era) => document.getElementById(`console-era-${era.id}`))
      .filter((el): el is HTMLElement => el !== null);
    if (headings.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveEra(entry.target.id.replace("console-era-", "") as ConsoleEra["id"]);
          }
        }
      },
      { rootMargin: "-25% 0px -65% 0px" },
    );
    headings.forEach((heading) => observer.observe(heading));
    return () => observer.disconnect();
  }, [eras, searching, expandedEras, view]);

  const jumpToEra = useCallback((id: ConsoleEra["id"]) => {
    if (showroom) {
      const first = eras.find((era) => era.id === id)?.items[0];
      if (first) focusConsole(orderedConsoles.indexOf(first));
      return;
    }
    const heading = document.getElementById(`console-era-${id}`);
    if (!heading) return;
    setActiveEra(id);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    heading.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    // Foco vai junto: teclado e controle continuam de onde a tela parou.
    heading.focus({ preventScroll: true });
  }, [showroom, eras, orderedConsoles, focusConsole]);

  const toggleEra = useCallback((id: ConsoleEra["id"]) => {
    setExpandedEras((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const libraryDef = library ? consoleLibraries[library.name] : undefined;

  return (
    <div ref={rootRef} className={cn("relative", showroom && "h-dvh min-h-[560px]")}>
      <div
        className={cn(
          "top-0 z-20 flex flex-wrap items-center gap-3 px-[clamp(1.5rem,4.4vw,5rem)] pt-6 pb-3",
          showroom ? "relative" : "sticky mb-5 bg-background/85 backdrop-blur-xl",
        )}
      >
        <h1 className="mr-3 text-3xl font-black tracking-tight">Consoles</h1>
        <div className="relative min-w-44 max-w-64 flex-1">
          <label htmlFor="console-search" className="sr-only">
            Buscar console ou jogo
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            id="console-search"
            ref={searchInputRef}
            value={query}
            onKeyDown={(e) => {
              if (e.key === "Escape" && query) setQuery("");
            }}
            onChange={(e) => {
              // Guarda onde a tela estava antes de a busca encolher a página.
              if (!searching && e.target.value.trim().length > 0) {
                const main = rootRef.current?.closest<HTMLElement>("main");
                savedScrollRef.current = main?.scrollTop ?? null;
              }
              setQuery(e.target.value);
            }}
            placeholder="Buscar console ou jogo"
            className="h-10 w-full rounded-xl border border-border bg-card/95 pr-10 pl-10 text-sm transition-[border-color,box-shadow] duration-150 placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring motion-reduce:transition-none"
          />
          {query && (
            <button
              type="button"
              aria-label="Limpar busca"
              onClick={() => {
                setQuery("");
                // O botão some ao limpar: sem isso o foco cai no body.
                searchInputRef.current?.focus();
              }}
              className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
        {!searching && (
          <nav
            aria-label="Ir para a época"
            className={cn("flex flex-wrap items-center gap-1.5", showroom && "max-[1279px]:hidden")}
          >
            {eras.map((era) => (
              <button
                key={era.id}
                type="button"
                onClick={() => jumpToEra(era.id)}
                aria-label={`Ir para ${era.label}`}
                aria-current={(currentEra ?? activeEra) === era.id ? "true" : undefined}
                className={cn(
                  "h-9 rounded-xl border px-3 text-[13px] font-semibold transition-[color,border-color,background-color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none",
                  (currentEra ?? activeEra) === era.id
                    ? "border-primary/60 bg-primary/15 text-foreground"
                    : "border-border bg-card/95 text-muted-foreground hover:border-primary/60 hover:text-foreground",
                )}
              >
                {era.shortcut}
              </button>
            ))}
          </nav>
        )}
        {!searching && view && (
          <div role="group" aria-label="Jeito de ver" className="ml-auto flex items-center gap-1 rounded-xl border border-border bg-card/70 p-1">
            {(
              [
                ["vitrine", "Vitrine", GalleryHorizontalEnd],
                ["todos", "Todas as logos", LayoutGrid],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                aria-label={label}
                title={label}
                aria-pressed={view === id}
                onClick={() => changeView(id)}
                className={cn(
                  "grid size-8 place-items-center rounded-lg transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-primary",
                  view === id ? "bg-white/15 text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </div>

      {searching ? (
        <div
          aria-busy={query !== deferredQuery || gamesLoading}
          className="px-[clamp(1.5rem,4.4vw,5rem)] pb-16"
        >
          {(matchedConsoles.length > 0 || matchedGames.length === 0) && (
          <section aria-labelledby="console-search-consoles" className="mb-10">
            <div className="mb-2 flex items-baseline gap-3">
              <h2 id="console-search-consoles" className="text-xl font-black tracking-tight">
                Consoles
              </h2>
              <span className="text-sm text-muted-foreground">
                {matchedConsoles.length}{" "}
                {matchedConsoles.length === 1 ? "console" : "consoles"}
              </span>
              <span aria-hidden="true" className="h-px flex-1 bg-border/70" />
            </div>
            {matchedConsoles.length > 0 ? (
              <ConsoleTiles
                items={matchedConsoles}
                heartConsole={identity.console}
                eagerFirst
                onOpen={openConsole}
              />
            ) : (
              <p className="py-8 text-muted-foreground">Nenhum console encontrado.</p>
            )}
          </section>
          )}

          {query.trim().length === 1 && (
            <section aria-labelledby="console-search-games" className="mb-10">
              <div className="mb-4 flex items-baseline gap-3">
                <h2 id="console-search-games" className="text-xl font-black tracking-tight">
                  Jogos
                </h2>
                <span aria-hidden="true" className="h-px flex-1 bg-border/70" />
              </div>
              <p className="py-8 text-muted-foreground">
                Digite pelo menos 2 letras pra buscar nos jogos.
              </p>
            </section>
          )}

          {searchingGames && (
            <section aria-labelledby="console-search-games" className="mb-10">
              <div className="mb-4 flex items-baseline gap-3">
                <h2 id="console-search-games" className="text-xl font-black tracking-tight">
                  Jogos
                </h2>
                {(!gamesLoading || allGames) && (
                  <span className="text-sm text-muted-foreground">
                    {shownGames.length}
                    {matchedGames.length > shownGames.length ? "+" : ""}{" "}
                    {shownGames.length === 1 ? "jogo" : "jogos"}
                  </span>
                )}
                <span aria-hidden="true" className="h-px flex-1 bg-border/70" />
              </div>
              {gamesLoading && !allGames ? (
                <p className="py-8 text-muted-foreground">Procurando nos catálogos…</p>
              ) : shownGames.length > 0 ? (
                <ul className="grid grid-cols-3 gap-x-4 gap-y-6 sm:grid-cols-4 xl:grid-cols-6 2xl:grid-cols-8">
                  {shownGames.map((game) => (
                    <li key={`${game.consoleName}-${game.id}`} className="min-w-0">
                      <button
                        type="button"
                        onClick={(event) => openGame(game, event.currentTarget)}
                        aria-label={`${game.title}, ${game.console}`}
                        className="group block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                      >
                        <span className="relative block aspect-[2/3] overflow-hidden rounded-[10px] bg-card ring-1 ring-transparent transition-[box-shadow,transform] duration-200 group-hover:-translate-y-0.5 group-hover:ring-primary group-focus-visible:ring-primary motion-reduce:transform-none motion-reduce:transition-none">
                          <CoverCase title={game.title} console={game.consoleName} />
                          <Image
                            cover
                            src={game.cover}
                            alt=""
                            fill
                            loading="lazy"
                            onError={(event) => {
                              event.currentTarget.style.display = "none";
                            }}
                            style={
                              game.cropTop
                                ? {
                                    transform: `scale(${1 / (1 - game.cropTop)}) translateY(${-game.cropTop * 50}%)`,
                                  }
                                : undefined
                            }
                            className="object-cover"
                          />
                        </span>
                        <span className="mt-2 block truncate text-sm font-semibold">
                          {game.title}
                        </span>
                        <span className="block truncate text-[13px] text-muted-foreground">
                          {game.console}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-8 text-muted-foreground">
                  {gamesIncomplete && !allGames
                    ? "Não foi possível carregar os catálogos. Mude a busca pra tentar de novo."
                    : "Nenhum jogo encontrado."}
                </p>
              )}
            </section>
          )}
        </div>
      ) : showroom ? (
        <ConsoleShowroom
          eras={eras}
          index={focusIndex}
          heartConsole={identity.console}
          paused={library !== null}
          onIndexChange={focusConsole}
          onOpen={openConsole}
          onOpenGame={openClassic}
        />
      ) : view === null ? null : (
        <div className="px-[clamp(1.5rem,4.4vw,5rem)] pb-16">
          {eras.map((era, eraIndex) => {
            const expanded = expandedEras.has(era.id);
            const visible = eraVisibleItems(era.items, expanded);
            const hiddenCount = era.items.length - visible.length;
            return (
              <section
                key={era.id}
                aria-labelledby={`console-era-${era.id}`}
                className="mb-10"
              >
                <div className="relative z-10 mb-2 flex items-baseline gap-3">
                  <h2
                    id={`console-era-${era.id}`}
                    tabIndex={-1}
                    className="scroll-mt-32 text-xl font-black tracking-tight outline-none focus-visible:text-primary"
                  >
                    {era.label}
                  </h2>
                  <span className="text-sm text-muted-foreground">
                    {era.items.length} {era.items.length === 1 ? "console" : "consoles"}
                  </span>
                  <span aria-hidden="true" className="h-px flex-1 bg-border/70" />
                </div>
                <ConsoleTiles
                  items={visible}
                  heartConsole={identity.console}
                  eagerFirst={eraIndex === 0}
                  onOpen={openConsole}
                />
                {hiddenCount > 0 || expanded ? (
                  <div className="mt-2 flex justify-center">
                    <button
                      type="button"
                      onClick={() => toggleEra(era.id)}
                      aria-expanded={expanded}
                      className="flex h-9 items-center gap-1.5 rounded-xl border border-border bg-card/95 px-3.5 text-[13px] font-semibold text-muted-foreground transition-[color,border-color] duration-150 hover:border-primary/60 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
                    >
                      {expanded ? "Ver menos" : `Ver os outros ${hiddenCount}`}
                      <ChevronDown
                        className={cn(
                          "size-4 transition-transform duration-200 motion-reduce:transition-none",
                          expanded && "rotate-180",
                        )}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                ) : null}
              </section>
            );
          })}
        </div>
      )}
      {library && libraryDef && (
        <ConsoleLibrary
          key={`${library.name}-${library.gameId ?? ""}`}
          def={libraryDef}
          consoleKey={library.name}
          initialGameId={library.gameId}
          openerRef={openerRef}
          onClose={() => {
            setLibrary(null);
            onLibraryClose?.();
          }}
        />
      )}
    </div>
  );
}

const SWITCH_NOTICE_KEY = "vyron.switch2.compatibility.dismissed.v2";
function noticeDismissed(): boolean {
  try { return localStorage.getItem(SWITCH_NOTICE_KEY) === "1"; } catch { return false; }
}
function ConsoleLibrary({ def, consoleKey, initialGameId, openerRef, onClose }: { consoleKey: string; def: { title: string; notice?: boolean; rawg?: boolean; load: () => Promise<Game[]> }; initialGameId?: string; openerRef: { current: HTMLElement | null }; onClose: () => void }) {
  const { title, notice } = def;
  const [libraryGames, setLibraryGames] = useState<Game[]>([]);
  const [libraryLoaded, setLibraryLoaded] = useState(false);
  const [libraryError, setLibraryError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    setLibraryError(false);
    def.load()
      .then((g) => { if (alive) { setLibraryGames(g); setLibraryLoaded(true); } })
      .catch(() => { if (alive) setLibraryError(true); });
    return () => { alive = false; };
  }, [def, loadAttempt]);
  const [noticeOpen, setNoticeOpen] = useState(false);
  useEffect(() => {
    if (notice && !initialGameId) setNoticeOpen(!noticeDismissed());
  }, [notice, initialGameId]);
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(96);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  // Capa clicada: o foco volta pra ela ao fechar o detalhe.
  const detailReturnRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    setVisibleCount(384);
    // Buscou rolado lá embaixo: os resultados começam do topo.
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [search, title]);
  const [columns, setColumns] = useState(8);
  const [hideNotice, setHideNotice] = useState(false);
  const [selectedGame, setSelectedGame] = useState<string | null>(initialGameId ?? null);
  // Mesma busca da tela de consoles: sem acento, caixa ou pontuação
  // ("pokemon" e "spiderman" acham "Pokémon" e "Spider-Man").
  const games = useMemo(
    () => libraryGames.filter((game) => searchTextMatches(game.title, search)),
    [libraryGames, search],
  );
  function loadMoreIfNearEnd(event: { currentTarget: HTMLDivElement }) {
    const el = event.currentTarget;
    if (visibleCount >= games.length) return;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 2400) {
      setVisibleCount((n) => Math.min(n + 384, games.length));
    }
  }
  // Jogo vindo da busca que não está mais no catálogo: não deixa a
  // seleção presa num detalhe que nunca abre (e o aviso do Switch 2,
  // pulado por causa dele, aparece como numa abertura normal).
  useEffect(() => {
    if (!libraryLoaded || !initialGameId) return;
    if (libraryGames.some((game) => game.id === initialGameId)) return;
    setSelectedGame(null);
    if (notice) setNoticeOpen(!noticeDismissed());
  }, [libraryLoaded, libraryGames, initialGameId, notice]);
  const currentGame = libraryGames.find((game) => game.id === selectedGame);
  const filled = useFilledMetadata(currentGame);
  // A etiqueta só ajuda quando a biblioteca mistura Grátis e Stars Pack;
  // quando é tudo igual, o selo do topo já diz.
  const mixedBadges = libraryGames.some((game) => game.badge !== "Stars Pack");
  const threads = typeof navigator !== "undefined" ? navigator.hardwareConcurrency : undefined;
  const ram = typeof navigator !== "undefined" ? (navigator as Navigator & { deviceMemory?: number }).deviceMemory : undefined;

  function persistHideNotice(hide: boolean) {
    try {
      if (hide) localStorage.setItem(SWITCH_NOTICE_KEY, "1");
      else localStorage.removeItem(SWITCH_NOTICE_KEY);
    } catch { /* storage unavailable */ }
  }
  function acknowledge() {
    persistHideNotice(hideNotice);
    setNoticeOpen(false);
  }

  const tier = /switch 2/i.test(title) || /playstation 5|xbox series/i.test(title)
    ? { gpu: "RTX 3060 / RX 6700 XT ou superior", cpu: "8 núcleos modernos · Ryzen 7 5700X / Core i7-12700", ram: "16 GB · 32 GB recomendados", storage: "SSD" }
    : /switch/i.test(title)
      ? { gpu: "GTX 1650 / RX 580 ou superior · 4 GB de VRAM", cpu: "6 núcleos modernos · Ryzen 5 3600 / Core i5-10400", ram: "16 GB", storage: "SSD recomendado" }
      : /playstation [34]|xbox( one| 360)?|wii ?u/i.test(title)
        ? { gpu: "GTX 1050 Ti / RX 560 ou superior", cpu: "4 núcleos modernos · Ryzen 3 3100 / Core i3-10100", ram: "8 GB · 16 GB recomendados", storage: "SSD recomendado" }
        : { gpu: "Gráficos integrados recentes ou placa dedicada simples", cpu: "2 núcleos modernos ou superior", ram: "4 GB · 8 GB recomendados", storage: "Qualquer unidade" };
  const requirements = [
    { icon: Monitor, label: "Placa de vídeo", value: tier.gpu, detected: "Modelo não detectado pelo navegador" },
    { icon: Cpu, label: "Processador", value: tier.cpu, detected: threads ? threads + " threads disponíveis" : "Modelo não detectado pelo navegador" },
    { icon: MemoryStick, label: "Memória", value: tier.ram, detected: ram ? "Estimativa limitada do navegador: " + ram + " GB" : "Capacidade não detectada" },
    { icon: HardDrive, label: "Armazenamento", value: tier.storage, detected: "Tipo de unidade não detectado pelo navegador" },
  ];

  const weight = currentGame?.weight ?? (/galaxy|zelda|mario kart|smash|odyssey|party|tennis|golf|paper mario|hyrule|pokemon|kirby|metroid|donkey kong/i.test(currentGame?.title ?? "") ? "pesado" : "medio");
  const gameSpec = {
    leve: { label: "Roda em PC simples", color: "text-emerald-400", bar: "bg-emerald-400", bars: 2, cpu: "Intel Core i3 / Ryzen 3 — 4 núcleos, de 2015 pra cá", gpu: "Gráficos integrados com Vulkan ou GTX 750 / RX 550", ram: "8 GB" },
    medio: { label: "Exige PC médio", color: "text-amber-400", bar: "bg-amber-400", bars: 3, cpu: "Intel Core i5 / Ryzen 5 — 6 núcleos, de 2017 pra cá", gpu: "Placa dedicada com Vulkan e 4 GB de memória (GTX 1050 Ti / RX 560 ou melhor)", ram: "16 GB" },
    pesado: { label: "Exige PC forte", color: "text-red-400", bar: "bg-red-400", bars: 4, cpu: "Intel Core i5/i7 de 8 núcleos ou Ryzen 5/7 — de 2017 pra cá", gpu: "Placa dedicada com Vulkan e 4 GB de memória (GTX 1650 / RX 5500 ou melhor)", ram: "16 GB" },
  }[weight];
  // Spec parcial nos catálogos (muito jogo sem gpu/ram): campo que
  // falta fica com a estimativa do nível, nunca vazio na tela.
  if (currentGame?.spec?.cpu) gameSpec.cpu = currentGame.spec.cpu;
  if (currentGame?.spec?.gpu) gameSpec.gpu = currentGame.spec.gpu;
  if (currentGame?.spec?.ram) gameSpec.ram = currentGame.spec.ram;
  const emulator = /switch 2|playstation 5|xbox series|playstation 4|xbox one/i.test(title) ? "emulador experimental"
    : /switch/i.test(title) ? "Ryujinx"
    : /playstation 3/i.test(title) ? "RPCS3"
    : /playstation 2/i.test(title) ? "PCSX2"
    : /^playstation$/i.test(title) ? "DuckStation"
    : /psp/i.test(title) ? "PPSSPP"
    : /wii ?u/i.test(title) ? "Cemu"
    : /gamecube|wii/i.test(title) ? "Dolphin"
    : /xbox 360/i.test(title) ? "Xenia"
    : /^xbox$/i.test(title) ? "xemu"
    : /3ds/i.test(title) ? "Azahar"
    : /nintendo ds/i.test(title) ? "melonDS"
    : /game boy advance/i.test(title) ? "mGBA"
    : /game boy/i.test(title) ? "SameBoy"
    : /super nintendo|sufami|satellaview/i.test(title) ? "Snes9x"
    : /^nes$|disk system/i.test(title) ? "Mesen"
    : /nintendo 64|64dd/i.test(title) ? "RMG (Mupen64Plus)"
    : /dreamcast|naomi|atomiswave/i.test(title) ? "Flycast"
    : /saturn/i.test(title) ? "Mednafen (Beetle Saturn)"
    : /mega drive|mega-cd|32x|master system|game gear|sg-1000|pico/i.test(title) ? "Genesis Plus GX"
    : /mame|cps|light gun/i.test(title) ? "MAME"
    : /finalburn/i.test(title) ? "FBNeo"
    : /neogeo pocket|neo geo pocket/i.test(title) ? "Beetle NeoPop"
    : /neo geo/i.test(title) ? "FBNeo"
    : /pc engine|supergrafx/i.test(title) ? "Beetle PCE"
    : /wonderswan/i.test(title) ? "Beetle WonderSwan"
    : /atari 2600/i.test(title) ? "Stella"
    : /atari 5200/i.test(title) ? "Atari800"
    : /atari 7800/i.test(title) ? "A7800"
    : /lynx/i.test(title) ? "Handy"
    : /jaguar/i.test(title) ? "BigPEmu"
    : /amiga|cdtv/i.test(title) ? "FS-UAE"
    : /virtual boy/i.test(title) ? "Beetle VB"
    : /pokémon mini/i.test(title) ? "PokeMini"
    : /3do/i.test(title) ? "Opera"
    : /cd-i/i.test(title) ? "CDiEmu"
    : "emulador do console";
  // Catálogo tem muito sizeGb negativo/zerado: só vale tamanho
  // positivo, senão cai na estimativa do nível (nunca "-22,9 GB").
  const sizeGb = currentGame?.sizeGb && currentGame.sizeGb > 0
    ? currentGame.sizeGb
    : weight === "pesado" ? 6.8 : weight === "medio" ? 4.5 : 1.2;
  const fmtGb = (n: number) => n < 0.1 ? Math.max(1, Math.round(n * 1024)) + " MB" : n.toFixed(1).replace(".", ",") + " GB";

  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[70] bg-[#0a0a10]/70" />
        <Dialog.Content
          aria-describedby={undefined}
          onEscapeKeyDown={(event) => {
            // Esc com busca digitada limpa a busca; o próximo fecha.
            if (search && document.activeElement?.id === "console-library-search") {
              event.preventDefault();
              setSearch("");
            }
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            const opener = openerRef.current;
            if (opener?.isConnected) opener.focus({ preventScroll: true });
            else document.getElementById("console-search")?.focus({ preventScroll: true });
          }}
          className="fixed inset-0 z-[71] flex flex-col overflow-hidden bg-[#0c0c0e]/90 text-white outline-none"
        >
          <ConsoleLight title={title} />
          <header className="relative shrink-0 px-5 pb-4 pt-8 sm:px-14">
            <div className="flex flex-wrap items-center gap-3">
              <Dialog.Close aria-label="Voltar aos consoles" className="grid size-10 shrink-0 place-items-center rounded-full bg-black/55 backdrop-blur hover:bg-black/75 focus-visible:outline-2 focus-visible:outline-violet-400">
                <ArrowLeft className="size-4" />
              </Dialog.Close>
              <div className="mr-auto flex flex-wrap items-center gap-x-3 gap-y-2">
                <Dialog.Title className="text-2xl font-bold tracking-tight drop-shadow"><ConsoleTitleMark title={title} /></Dialog.Title>
                <span className="text-sm font-medium text-white/70">{libraryLoaded ? [consoleSinceLabel(title), `${libraryGames.length} jogos`].filter(Boolean).join(" · ") : libraryError ? "Não carregou" : "Carregando…"}</span>
                <span className="flex items-center gap-2 rounded-lg bg-black/55 py-1.5 pl-1.5 pr-3.5 text-[13px] font-semibold ring-1 ring-white/10 backdrop-blur">
                  <span className="grid size-6 place-items-center rounded-md bg-gradient-to-br from-fuchsia-500 to-pink-600"><Sparkles className="size-3.5" /></span>
                  Stars Pack
                </span>
                {notice && <button id="switch-compatibility" type="button" aria-label="Compatibilidade" onClick={() => { try { setHideNotice(localStorage.getItem(SWITCH_NOTICE_KEY) === "1"); } catch { setHideNotice(false); } setNoticeOpen(true); }} className="grid size-8 place-items-center rounded-full border border-white/15 bg-black/35 text-white/80 backdrop-blur hover:bg-black/60">
                  <Info className="size-4" />
                </button>}
              </div>
              <label className="relative min-w-44 grow sm:max-w-[300px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 z-10 size-4 -translate-y-1/2 text-white/50" />
                <input id="console-library-search" value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Buscar jogo" placeholder="Buscar jogo" style={{ textAlign: "left" }} className="h-10 w-full rounded-lg border border-white/10 bg-black/55 pl-10 pr-3 text-left text-sm backdrop-blur placeholder:text-white/50 [&::placeholder]:text-left focus:outline-none focus:ring-2 focus:ring-violet-500" />
              </label>
              <div className="flex h-10 items-center rounded-lg border border-white/10 bg-black/55 text-sm backdrop-blur" aria-label="Tamanho das capas">
                <button type="button" aria-label="Menos colunas" disabled={columns <= 4} onClick={() => setColumns((n) => n - 1)} className="grid h-full w-7 place-items-center rounded-l-lg hover:bg-white/10 disabled:opacity-30"><Minus className="size-4" /></button>
                <span className="w-6 text-center font-semibold tabular-nums">{columns}</span>
                <button type="button" aria-label="Mais colunas" disabled={columns >= 10} onClick={() => setColumns((n) => n + 1)} className="grid h-full w-7 place-items-center rounded-r-lg hover:bg-white/10 disabled:opacity-30"><Plus className="size-4" /></button>
              </div>
            </div>
          </header>
          <div ref={scrollRef} onScroll={loadMoreIfNearEnd} data-native-scroll className="relative flex-1 overflow-y-auto overscroll-contain px-5 pb-10 pt-3 sm:px-14">
            {games.length ? (
              <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, max(132px, calc((100% - ${(columns - 1) * 12}px) / ${columns}))), 1fr))` }}>
                {games.slice(0, visibleCount).map((game, index) => (
                  <button type="button" key={game.id} data-pad-first={index === 0 ? "" : undefined} onClick={(event) => { detailReturnRef.current = event.currentTarget; setSelectedGame(game.id); }} aria-label={game.title} className="group overflow-hidden rounded-[10px] bg-[#171421] text-left ring-1 ring-white/10 shadow-[0_14px_30px_-14px_rgba(0,0,0,.9)] transition hover:-translate-y-0.5 hover:ring-white/45 focus-visible:outline-2 focus-visible:outline-violet-400 motion-reduce:transform-none">
                    <div className="relative aspect-[2/3] overflow-hidden rounded-[10px]">
                      <CoverCase title={game.title} console={title} />
                      {(() => { const src = getManualMetadata(game).cover || game.cover || getCachedMetadata(game).cover || ""; return src ? <Image cover priority={index < 32} src={src} alt="" fill onError={(event) => { event.currentTarget.style.display = "none"; }} style={game.cropTop ? { transform: `scale(${1 / (1 - game.cropTop)}) translateY(${-game.cropTop * 50}%)` } : undefined} className="object-cover transition-[filter] duration-300 group-hover:brightness-110" /> : null; })()}
                      {game.showTitle && (
                        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-2.5 pb-2 pt-8 text-[12px] font-semibold leading-tight text-white">{game.title}</span>
                      )}
                      {mixedBadges && game.badge === "Stars Pack" && (
                        <span aria-hidden="true" className="absolute right-3 top-0 flex h-[36px] w-[26px] items-start justify-center bg-gradient-to-b from-[#ff607e] to-[#dc087c] pt-2 text-white shadow-md [clip-path:polygon(0_0,100%_0,100%_100%,50%_82%,0_100%)]">
                          <Sparkles className="size-3" />
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            ) : libraryError ? (
              <div className="flex min-h-52 flex-col items-center justify-center gap-3 text-white/50">
                <Gamepad2 className="size-8" />
                <p>Não foi possível carregar esta biblioteca.</p>
                <button type="button" onClick={() => setLoadAttempt((n) => n + 1)} className="rounded-xl border border-white/15 bg-black/55 px-4 py-2 text-sm font-semibold text-white/85 backdrop-blur hover:bg-black/75 focus-visible:outline-2 focus-visible:outline-violet-400">Tentar de novo</button>
              </div>
            ) : (
              <div className="flex min-h-52 flex-col items-center justify-center gap-3 text-white/50"><Gamepad2 className="size-8" /><p>{!libraryLoaded ? "Carregando biblioteca…" : search ? "Nenhum jogo encontrado." : "Nenhum jogo nesta biblioteca ainda."}</p></div>
            )}
            {visibleCount >= games.length && games.length > 0 && def.rawg && <p className="pt-6 text-center text-[11px] text-white/35">Dados do catálogo: <a href="https://rawg.io" target="_blank" rel="noreferrer" className="underline hover:text-white/60">RAWG</a></p>}
            
          </div>
        </Dialog.Content>
      </Dialog.Portal>

      <Dialog.Root open={noticeOpen} onOpenChange={setNoticeOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[80] bg-black/70 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
          <Dialog.Content
            onCloseAutoFocus={(event) => { event.preventDefault(); document.getElementById("switch-compatibility")?.focus(); }}
            className="fixed left-1/2 top-1/2 z-[81] max-h-[calc(100dvh-28px)] w-[min(640px,calc(100vw-28px))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[20px] border border-white/10 bg-[#121218] text-white shadow-[0_24px_90px_rgba(0,0,0,.65)] outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
          >
            <div className="relative isolate flex min-h-[180px] items-end overflow-hidden bg-[#29202d] px-7 pb-6 pt-14 sm:min-h-[240px]">
              <img src={switchBanner} alt="" className="absolute inset-0 -z-20 size-full object-cover object-center" onError={(event) => { event.currentTarget.style.display = "none"; }} />
              <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(15,13,20,.38),transparent_75%),linear-gradient(0deg,#121218_0%,rgba(18,18,24,.48)_30%,transparent_72%)]" />
              <Dialog.Close aria-label="Fechar aviso" className="absolute right-3 top-3 grid size-9 place-items-center rounded-full border border-white/15 bg-black/40 text-white/85 hover:bg-black/65 focus-visible:outline-2 focus-visible:outline-white"><X className="size-4" /></Dialog.Close>
              <div>
                <span className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-amber-300/35 bg-black/45 px-2.5 py-1 text-[10px] font-bold tracking-[.14em] text-amber-200 backdrop-blur-sm">BETA</span>
                <Dialog.Title className="text-[26px] font-bold leading-tight tracking-tight drop-shadow-lg sm:text-[30px]">Nintendo Switch 2</Dialog.Title>
              </div>
            </div>

            <div className="px-6 pb-3 pt-1 sm:px-7">
              <Dialog.Description className="text-sm leading-[1.65] text-white/75">A compatibilidade com o Nintendo Switch 2 é <strong className="font-semibold text-white">experimental</strong>. Alguns jogos podem não abrir, travar ou apresentar desempenho abaixo do esperado, dependendo do seu PC e do emulador.</Dialog.Description>
              <h3 className="mb-2 mt-4 text-[13px] font-bold text-white">Hardware recomendado</h3>
              <div className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0d0d13]">
                {requirements.map(({ icon: Icon, label, value, detected }) => (
                  <div key={label} className="grid grid-cols-[minmax(102px,32%)_1fr] items-center gap-3 px-3.5 py-2.5 sm:px-4">
                    <div className="flex items-center gap-2.5 text-xs font-medium text-white/60"><span className="grid size-7 shrink-0 place-items-center rounded-lg bg-violet-500/10 ring-1 ring-violet-400/20"><Icon className="size-3.5 text-violet-300" /></span><span>{label}</span></div>
                    <div>
                      <p className="text-[13px] font-semibold leading-snug text-white/95">{value}</p>
                      <p className="mt-1 text-[11px] leading-snug text-white/60"><span className="text-white/40">Seu PC: </span>{detected}</p>
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-white/50">Os requisitos são uma referência ainda não validada pela Vyron. A detecção de hardware nesta versão é limitada; o desempenho pode variar.</p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] bg-black/20 px-6 py-4 sm:px-7">
              <div className="flex items-center gap-3">
                <button type="button" role="switch" aria-checked={hideNotice} aria-label="Não mostrar de novo" onClick={() => { const next = !hideNotice; setHideNotice(next); persistHideNotice(next); }} className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400 ${hideNotice ? "bg-gradient-to-r from-fuchsia-500 to-pink-500" : "bg-white/15 hover:bg-white/25"}`}>
                  <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all duration-200 ${hideNotice ? "left-[22px]" : "left-0.5"}`} />
                </button>
                <div className="leading-tight">
                  <p className="text-[13px] font-medium text-white/85">Não mostrar de novo</p>
                  <p className="mt-0.5 text-[11px] text-white/45">Dá pra reativar no botão ⓘ da tela do Switch 2</p>
                </div>
              </div>
              <button type="button" onClick={acknowledge} className="rounded-xl border border-white/10 bg-gradient-to-r from-[#e0245e] to-[#c92d35] px-7 py-3.5 text-sm font-semibold text-white shadow-[0_4px_14px_rgba(201,45,53,.14)] transition-[transform,box-shadow,filter] duration-[250ms] ease-out hover:scale-[1.03] hover:brightness-110 hover:shadow-[0_0_22px_rgba(201,45,53,.38)] active:scale-[.97] motion-reduce:transform-none motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-300">Entendi, vamos jogar</button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <Dialog.Root open={Boolean(currentGame)} onOpenChange={(open) => { if (!open) setSelectedGame(null); }}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-sm" />
          <Dialog.Content
            onCloseAutoFocus={(event) => {
              const cover = detailReturnRef.current;
              if (cover?.isConnected) {
                event.preventDefault();
                cover.focus({ preventScroll: true });
              }
            }}
            className="fixed left-1/2 top-1/2 z-[81] grid max-h-[calc(100dvh-32px)] w-[min(1180px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[24px] border border-white/10 bg-[#09080e] text-white shadow-2xl outline-none sm:grid-cols-[27%_1fr] data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
          >
            {currentGame && <>
              <aside className="relative isolate flex min-h-52 items-center justify-center overflow-hidden p-8 sm:min-h-[580px]">
                <Image priority src={(currentGame as typeof currentGame & { background?: string }).background || filled.cover} alt="" className={cn("absolute inset-0 -z-20 size-full object-cover opacity-80", !(currentGame as typeof currentGame & { background?: string }).background && "scale-105 blur-[2px]")} onError={(event) => { const image = event.currentTarget; image.style.opacity = "0"; }} />
                <div className="absolute inset-0 -z-10 bg-gradient-to-r from-transparent via-[#09080e]/15 to-[#09080e]"/>
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#09080e] via-transparent to-black/10"/>
                {/* Mesmo corte da grade: capa com faixa de logo não volta no detalhe. */}
                <span className="relative block aspect-[2/3] w-full max-w-[200px] overflow-hidden rounded-2xl shadow-2xl ring-1 ring-white/15">
                  {filled.cover && <Image cover priority src={filled.cover} alt={currentGame.title} fill onError={(event) => { event.currentTarget.style.display = "none"; }} style={currentGame.cropTop ? { transform: `scale(${1 / (1 - currentGame.cropTop)}) translateY(${-currentGame.cropTop * 50}%)` } : undefined} className="object-cover"/>}
                </span>
              </aside>
              <div className="flex min-w-0 flex-col p-6 sm:p-9">
                <Dialog.Close aria-label="Fechar detalhes" className="absolute right-5 top-5 grid size-9 place-items-center rounded-lg text-white/55 hover:bg-white/10 hover:text-white"><X className="size-4" /></Dialog.Close>
                <p className="mb-1 pr-10 text-sm text-white/50">{currentGame.platform}</p>
                <Dialog.Title className="pr-10 text-3xl font-bold tracking-tight">{currentGame.title}</Dialog.Title>
                {filled.description ? <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/65">{filled.description}</p> : <Dialog.Description className="sr-only">Informações de armazenamento, requisitos e disponibilidade do jogo.</Dialog.Description>}
                <div className="mt-8 grid items-start gap-5 lg:grid-cols-2">
                  <section className="rounded-2xl bg-white/[.035] p-6">
                    <h3 className="flex items-center gap-2 text-xl font-bold text-white"><HardDrive className="size-5 text-white/60" /> Espaço estimado</h3>
                    <div className="mt-5 grid grid-cols-2 gap-4">
                      <div><p className="text-xs text-white/50">Tamanho estimado do jogo</p><p className="mt-1 text-2xl font-bold">{fmtGb(sizeGb)}</p></div>
                      <div><p className="text-xs text-white/50">Você tem livre</p><p className="mt-1 text-2xl font-bold text-white/80">No app Windows</p></div>
                    </div>
                    <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-white/40" style={{ width: Math.min(100, sizeGb * 2) + "%" }} /></div>
                    <div className="mt-2 flex justify-between text-xs text-white/45"><span>Este jogo</span><span>Tamanho estimado</span></div>
                    <p className="mt-5 text-sm leading-relaxed text-white/55">Estimativa pelo console, ainda não é o tamanho real deste jogo. O tamanho exato e o espaço livre do seu disco são conferidos pelo aplicativo Windows antes de baixar.</p>
                  </section>
                  <section className="rounded-2xl bg-white/[.035] p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className={`text-xl font-bold ${gameSpec.color}`}>{gameSpec.label}</h3>
                        <p className="mt-2 text-sm leading-relaxed text-white/60">{title} roda pelo <strong className="font-semibold text-white/85">{emulator}</strong>. Hardware estimado pra rodar:</p>
                      </div>
                      <span aria-hidden="true" className="flex items-end gap-1 pt-1">{[0,1,2,3].map((i) => <span key={i} className={`w-1.5 rounded-sm ${i < gameSpec.bars ? gameSpec.bar : "bg-white/15"}`} style={{ height: 8 + i * 5 }} />)}</span>
                    </div>
                    <dl className="mt-5 space-y-4">
                      <div><dt className="text-xs text-white/45">Processador</dt><dd className="mt-1 text-sm font-semibold leading-snug text-white/95">{gameSpec.cpu}</dd></div>
                      <div><dt className="text-xs text-white/45">Placa de vídeo</dt><dd className="mt-1 text-sm font-semibold leading-snug text-white/95">{gameSpec.gpu}</dd></div>
                      <div><dt className="text-xs text-white/45">Memória (RAM)</dt><dd className="mt-1 text-sm font-semibold leading-snug text-white/95">{gameSpec.ram}</dd></div>
                    </dl>
                    <p className="mt-4 text-xs leading-relaxed text-white/45">Estimativa geral do console — ainda não é o requisito exato deste jogo, nem uma garantia de que roda no seu PC.</p>
                  </section>
                </div>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-12">
                  <AddGame
                    label={planName(currentGame)}
                    platform={currentGame.platform}
                    consoleKey={consoleKey}
                    gameId={currentGame.id}
                    onAdd={() => {
                      void startDownload({ ...currentGame, consoleKey }).then((ok) => {
                        if (ok) toast.success(`Baixando ${currentGame.title}`, { description: "Acompanhe em Downloads." });
                        else toast.error("Não deu pra baixar", { description: getDownloadError() });
                      });
                    }}
                  >
                    <Dialog.Close className="px-3 py-3 text-sm text-white/65 hover:text-white">Cancelar</Dialog.Close>
                  </AddGame>
                </div>
              </div>
            </>}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </Dialog.Root>
  );
}
