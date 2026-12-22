import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/meus-jogos")({
  validateSearch: (search: Record<string, unknown>): { demo?: 1; ordenar?: "recentes" | "az" } => ({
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
import { ChevronDown, Play, Plus, Search, Star, Trash2 } from "lucide-react";
import { EmptyState } from "@/components/arena/empty-state";
import { CoverCase, hideBroken, launchGame } from "@/components/arena/moments/moments";
import {
  demoInstalledGames,
  loadInstalledGames,
  saveInstalledGames,
  type InstalledGame,
} from "@/lib/installed-games";
import { cn } from "@/lib/utils";
import { useModalFocus } from "@/lib/use-modal-focus";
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
  boxesPerShelf,
  chunkShelfRows,
  consoleColor,
  fullConsoleName,
  GAME_BOX_GAP,
  GAME_BOX_HEIGHT,
  GAME_BOX_WIDTH,
  groupGamesByConsole,
} from "@/lib/my-games-shelf";

/** Busca sem acento nem caixa: "pokemon" acha "Pokémon". */
function normalizeSearch(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase();
}

/** Porcentagem do download, igual à barra lateral e à tela Downloads. */
function useDownloadPercent(): { percent: number; paused: boolean } {
  const { downloadedMb, paused } = useDownload();
  return {
    percent: Math.min(100, Math.floor((downloadedMb / DOWNLOAD_TOTAL_MB) * 100)),
    paused,
  };
}

/**
 * Fundo da tela: a capa do jogo selecionado, bem desfocada, sumindo
 * para o preto embaixo. Na troca, a capa nova entra por cima da
 * anterior (crossfade), sem piscar.
 */
function ShelfBackdrop({ cover }: { cover: string | null }) {
  const [layers, setLayers] = useState<{
    previous: string | null;
    current: string | null;
    entered: boolean;
  }>({ previous: null, current: cover, entered: true });

  useEffect(() => {
    setLayers((prev) => {
      if (prev.current === cover) return prev;
      return { previous: prev.current, current: cover, entered: false };
    });
  }, [cover]);

  useEffect(() => {
    if (layers.entered) return;
    const frame = window.requestAnimationFrame(() =>
      setLayers((prev) => ({ ...prev, entered: true })),
    );
    return () => window.cancelAnimationFrame(frame);
  }, [layers.entered, layers.current]);

  // A camada anterior sai depois do crossfade. Efeito separado: no
  // mesmo efeito do rAF, o cleanup ao virar `entered` cancelava o
  // timer e a capa antiga ficava pra sempre embaixo da nova.
  useEffect(() => {
    if (!layers.previous) return;
    const timer = window.setTimeout(
      () => setLayers((prev) => ({ ...prev, previous: null })),
      550,
    );
    return () => window.clearTimeout(timer);
  }, [layers.previous, layers.current]);

  if (!layers.current && !layers.previous) return null;
  const art = (src: string, opacity: number) => (
    <img
      key={src}
      src={src}
      alt=""
      aria-hidden
      className="absolute inset-0 size-full scale-[1.08] object-cover transition-opacity duration-500 motion-reduce:transition-none"
      style={{
        opacity,
        filter: "blur(64px) saturate(1.9) brightness(1.25)",
      }}
    />
  );
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 h-[78vh] overflow-hidden"
      style={{
        maskImage: "linear-gradient(180deg, #000 58%, transparent 100%)",
        WebkitMaskImage: "linear-gradient(180deg, #000 58%, transparent 100%)",
      }}
    >
      {layers.previous && art(layers.previous, 0.8)}
      {layers.current && art(layers.current, layers.entered ? 0.8 : 0)}
      <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/55" />
    </div>
  );
}

/** Lombada fina e reflexo diagonal, por cima de qualquer capa. */
function BoxFinish({ consoleLabel }: { consoleLabel: string }) {
  const color = consoleColor(consoleLabel);
  return (
    <>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-[13px]"
        style={{
          background: `linear-gradient(90deg, rgba(3,4,8,.88) 0%, color-mix(in srgb, ${color} 42%, #05070d) 58%, color-mix(in srgb, ${color} 16%, #000) 100%)`,
          boxShadow: "inset -1px 0 0 rgba(255,255,255,.22), inset 1px 0 0 rgba(255,255,255,.08)",
        }}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 z-10"
        style={{
          background:
            "linear-gradient(112deg, rgba(255,255,255,.2) 0, rgba(255,255,255,.05) 26%, transparent 27%)",
        }}
      />
    </>
  );
}

const boxShellClass =
  "relative shrink-0 transition-transform duration-200 motion-reduce:transform-none motion-reduce:transition-none";
const boxFaceClass = "absolute inset-0 overflow-hidden rounded-[2px_8px_8px_2px]";

function boxShadow(selected: boolean): string {
  return selected
    ? "0 0 0 2px #a78bfa, 0 0 34px rgba(167,139,250,.55), 0 22px 44px rgba(0,0,0,.55)"
    : "0 16px 34px rgba(0,0,0,.5)";
}

/** Caixa do jogo instalado: capa de frente, em pé na prateleira. */
function GameBox({
  game,
  consoleLabel,
  selected,
  justInstalled,
  onActivate,
  onDeactivate,
  onPlay,
  onToggleFavorite,
  onRemove,
}: {
  game: InstalledGame;
  consoleLabel: string;
  selected: boolean;
  justInstalled: boolean;
  onActivate: () => void;
  onDeactivate: () => void;
  onPlay: (g: InstalledGame) => void;
  onToggleFavorite: (id: string) => void;
  onRemove: (g: InstalledGame) => void;
}) {
  return (
    <div
      className={cn(boxShellClass, selected && "z-20", justInstalled && "shelf-drop")}
      style={{
        width: GAME_BOX_WIDTH,
        height: GAME_BOX_HEIGHT,
        transform: selected ? "translateY(-10px) scale(1.04)" : undefined,
      }}
      onMouseEnter={onActivate}
      onMouseLeave={onDeactivate}
      onFocus={onActivate}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onDeactivate();
      }}
    >
      {justInstalled && (
        <span className="absolute -top-4 left-1/2 z-30 -translate-x-1/2 rounded-full bg-primary px-2.5 py-1 text-[11px] font-bold whitespace-nowrap text-primary-foreground shadow-lg">
          Pronto pra jogar
        </span>
      )}
      <button
        type="button"
        data-pad-first
        aria-label={`Jogar ${game.title}`}
        onClick={() => onPlay(game)}
        className={cn(boxFaceClass, "block text-left focus-visible:outline-none")}
        style={{ boxShadow: boxShadow(selected) }}
      >
        <CoverCase title={game.title} console={game.console} />
        <img
          src={game.cover}
          alt=""
          loading="lazy"
          onError={hideBroken}
          className="absolute inset-0 size-full object-cover"
        />
        <BoxFinish consoleLabel={consoleLabel} />
        <span
          aria-hidden
          className={cn(
            "absolute right-4 bottom-4 z-20 grid size-[52px] place-items-center rounded-full bg-violet-600 shadow-[0_10px_28px_rgba(124,58,237,.65)] transition duration-200 motion-reduce:transition-none",
            selected ? "scale-100 opacity-100" : "scale-90 opacity-0",
          )}
        >
          <Play className="size-6 fill-white text-white" />
        </span>
      </button>
      <button
        type="button"
        aria-label={`Remover ${game.title}`}
        title="Remover"
        onClick={() => onRemove(game)}
        className={cn(
          "absolute top-3 left-5 z-20 grid size-9 place-items-center rounded-full bg-black/55 text-white backdrop-blur-sm transition duration-200 hover:bg-black/75 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none",
          selected ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      >
        <Trash2 className="size-[18px]" />
      </button>
      <button
        type="button"
        aria-label={game.favorite ? `Desfavoritar ${game.title}` : `Favoritar ${game.title}`}
        aria-pressed={!!game.favorite}
        title={game.favorite ? "Desfavoritar" : "Favoritar"}
        onClick={() => onToggleFavorite(game.id)}
        className={cn(
          "absolute top-3 right-3 z-20 grid size-9 place-items-center rounded-full bg-black/55 text-white backdrop-blur-sm transition duration-200 hover:bg-black/75 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none",
          selected ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      >
        <Star className={cn("size-[18px]", game.favorite && "fill-amber-300 text-amber-300")} />
      </button>
    </div>
  );
}

/**
 * Caixa do jogo baixando: capa em cinza escuro que vai ganhando cor
 * de baixo para cima conforme a porcentagem, com a linha roxa
 * brilhante no limite. Clicar leva para Downloads.
 */
function DownloadingBox({
  game,
  consoleLabel,
  selected,
  onActivate,
  onDeactivate,
}: {
  game: InstalledGame;
  consoleLabel: string;
  selected: boolean;
  onActivate: () => void;
  onDeactivate: () => void;
}) {
  const { percent, paused } = useDownloadPercent();
  return (
    <div
      className={cn(boxShellClass, selected && "z-20")}
      style={{
        width: GAME_BOX_WIDTH,
        height: GAME_BOX_HEIGHT,
        transform: selected ? "translateY(-10px) scale(1.04)" : undefined,
      }}
      onMouseEnter={onActivate}
      onMouseLeave={onDeactivate}
      onFocus={onActivate}
      onBlur={onDeactivate}
    >
      <Link
        to="/downloads"
        aria-label={`Baixando ${game.title}, ${percent}%. Ver o download`}
        className={cn(boxFaceClass, "block focus-visible:outline-none")}
        style={{ boxShadow: boxShadow(selected) }}
      >
        <img
          src={game.cover}
          alt=""
          loading="lazy"
          className="absolute inset-0 size-full object-cover"
          style={{ filter: "grayscale(1) brightness(.42) contrast(.96)" }}
        />
        <img
          src={game.cover}
          alt=""
          aria-hidden
          loading="lazy"
          className="absolute inset-0 size-full object-cover transition-[clip-path] duration-500 motion-reduce:transition-none"
          style={{ clipPath: `inset(${100 - percent}% 0 0 0)` }}
        />
        {percent > 0 && percent < 100 && (
          <span
            aria-hidden
            className="absolute inset-x-0 z-10 h-[2px] bg-violet-300 shadow-[0_0_14px_3px_rgba(167,139,250,.85)] transition-[bottom] duration-500 motion-reduce:transition-none"
            style={{ bottom: `${percent}%` }}
          />
        )}
        <BoxFinish consoleLabel={consoleLabel} />
        <span aria-hidden className="absolute inset-0 z-20 grid place-items-center text-center">
          <span>
            <span className="block text-4xl font-black text-white drop-shadow-[0_2px_10px_rgba(0,0,0,.85)]">
              {percent}%
            </span>
            {paused && (
              <span className="mt-1 block text-xs font-semibold tracking-wide text-white/85 uppercase drop-shadow">
                Pausado
              </span>
            )}
          </span>
        </span>
      </Link>
    </div>
  );
}

/** Caixa tracejada no fim da prateleira, levando para Consoles. */
function AddGameBox({ onActivate }: { onActivate: () => void }) {
  return (
    <Link
      to="/consoles"
      aria-label="Adicionar jogo"
      onMouseEnter={onActivate}
      onFocus={onActivate}
      className="grid shrink-0 place-items-center rounded-[2px_8px_8px_2px] border border-dashed border-white/25 text-center transition duration-200 hover:border-violet-300/70 hover:bg-white/[.04] focus-visible:border-violet-300 focus-visible:outline-none motion-reduce:transition-none"
      style={{ width: GAME_BOX_WIDTH, height: GAME_BOX_HEIGHT }}
    >
      <span>
        <Plus aria-hidden className="mx-auto size-5 text-white/70" />
        <span className="mt-2 block text-sm font-medium text-white/75">Adicionar jogo</span>
      </span>
    </Link>
  );
}

/** Rótulo embaixo da prateleira, alinhado à caixa. */
function DownloadingLabel() {
  const { percent, paused } = useDownloadPercent();
  return <>{paused ? `Pausado · ${percent}%` : `Baixando · ${percent}%`}</>;
}

function BoxLabel({ game, downloading }: { game: InstalledGame; downloading: boolean }) {
  return (
    <div className="min-w-0 shrink-0" style={{ width: GAME_BOX_WIDTH }}>
      <p className="truncate text-base font-bold">{game.title}</p>
      <p className="truncate text-sm text-muted-foreground">
        {downloading ? (
          <DownloadingLabel />
        ) : (
          `${relativePlayedLabel(game.lastPlayedAt)} · ${game.playMinutes ?? 0} min jogados`
        )}
      </p>
    </div>
  );
}

/** A prateleira roxa: superfície em perspectiva e borda da frente. */
function ShelfBoard() {
  return (
    <div aria-hidden className="relative z-0 -mt-[17px]">
      <div
        className="h-[34px]"
        style={{
          background: "linear-gradient(180deg, rgba(150,120,230,.04), rgba(160,130,240,.26))",
          clipPath: "polygon(1.2% 0, 98.8% 0, 100% 100%, 0 100%)",
        }}
      />
      <div
        className="h-3"
        style={{
          background: "linear-gradient(180deg, #3b3358, #17132a)",
          borderTop: "1px solid rgba(214,196,255,.7)",
          boxShadow: "0 20px 34px -10px rgba(124,58,237,.45)",
        }}
      />
    </div>
  );
}

type ShelfItem = { kind: "game"; game: InstalledGame } | { kind: "add" };

/**
 * Uma prateleira de largura total por console, com as caixas de
 * frente em pé. Se não couber na largura, continua em outra
 * prateleira embaixo, dentro da mesma seção.
 */
function GameShelves({
  games,
  downloading,
  justInstalledId,
  selectedId,
  onActivate,
  onDeactivate,
  onPlay,
  onToggleFavorite,
  onRemove,
}: {
  games: InstalledGame[];
  downloading: boolean;
  justInstalledId: string | null;
  selectedId: string | null;
  onActivate: (id: string | null) => void;
  onDeactivate: (id: string) => void;
  onPlay: (g: InstalledGame) => void;
  onToggleFavorite: (id: string) => void;
  onRemove: (g: InstalledGame) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [perShelf, setPerShelf] = useState(4);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () => setPerShelf(boxesPerShelf(el.clientWidth));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const shelves = groupGamesByConsole(games);

  return (
    <div ref={wrapRef}>
      {shelves.map((shelf, shelfIndex) => {
        const installedCount = shelf.games.filter(
          (g) => !(downloading && g.id === DOWNLOAD_GAME_ID),
        ).length;
        const items: ShelfItem[] = shelf.games.map((game) => ({
          kind: "game" as const,
          game,
        }));
        // A caixa "+ Adicionar jogo" fecha a última prateleira.
        if (shelfIndex === shelves.length - 1) items.push({ kind: "add" });
        const rows = chunkShelfRows(items, perShelf);
        const color = consoleColor(shelf.label);
        return (
          <section
            key={shelf.label}
            aria-label={`Prateleira ${shelf.name}`}
            className={shelfIndex === 0 ? "mt-9" : "mt-14"}
          >
            <h2 className="flex items-center gap-2.5 text-[20px] leading-tight font-extrabold">
              <span
                aria-hidden
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: color, boxShadow: `0 0 10px ${color}` }}
              />
              {shelf.name}
              <span className="text-sm font-semibold text-muted-foreground">
                {installedCount > 0
                  ? `${installedCount} ${installedCount === 1 ? "jogo" : "jogos"}`
                  : "1 baixando"}
              </span>
            </h2>
            {rows.map((row, rowIndex) => (
              <div key={rowIndex} className={rowIndex === 0 ? "mt-5" : "mt-10"}>
                <ul className="relative z-10 flex items-end px-2" style={{ gap: GAME_BOX_GAP }}>
                  {row.map((item) =>
                    item.kind === "add" ? (
                      <li key="add" className="shrink-0">
                        <AddGameBox onActivate={() => onActivate(null)} />
                      </li>
                    ) : (
                      <li key={item.game.id} className="shrink-0">
                        {downloading && item.game.id === DOWNLOAD_GAME_ID ? (
                          <DownloadingBox
                            game={item.game}
                            consoleLabel={shelf.label}
                            selected={selectedId === item.game.id}
                            onActivate={() => onActivate(item.game.id)}
                            onDeactivate={() => onDeactivate(item.game.id)}
                          />
                        ) : (
                          <GameBox
                            game={item.game}
                            consoleLabel={shelf.label}
                            selected={selectedId === item.game.id}
                            justInstalled={item.game.id === justInstalledId}
                            onActivate={() => onActivate(item.game.id)}
                            onDeactivate={() => onDeactivate(item.game.id)}
                            onPlay={onPlay}
                            onToggleFavorite={onToggleFavorite}
                            onRemove={onRemove}
                          />
                        )}
                      </li>
                    ),
                  )}
                </ul>
                <ShelfBoard />
                <div className="mt-4 flex px-2" style={{ gap: GAME_BOX_GAP }} aria-hidden={false}>
                  {row.map((item) =>
                    item.kind === "add" ? (
                      <div
                        key="add-label"
                        aria-hidden
                        className="shrink-0"
                        style={{ width: GAME_BOX_WIDTH }}
                      />
                    ) : (
                      <BoxLabel
                        key={item.game.id}
                        game={item.game}
                        downloading={downloading && item.game.id === DOWNLOAD_GAME_ID}
                      />
                    ),
                  )}
                </div>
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
  const [loaded, setLoaded] = useState(false);
  const [justInstalledId, setJustInstalledId] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const downloadCompleted = useDownloadCompleted();
  const downloadActive = useDownloadActive();

  // Download terminou: a caixa nova entra em Meus jogos e cai na
  // prateleira com "Pronto pra jogar" (uma vez por sessão).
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

  // Atualização funcional: duas ações seguidas (favoritar + jogar,
  // remover com o download terminando) não sobrescrevem uma à outra
  // a partir de uma lista velha do render.
  const updateGames = (updater: (prev: InstalledGame[]) => InstalledGame[]) => {
    setGames((prev) => {
      const next = updater(prev);
      // Demo is only a preview; never overwrite the real installed list with it.
      if (!demo) saveInstalledGames(next);
      return next;
    });
  };

  const toggleFavorite = (id: string) =>
    updateGames((prev) => prev.map((g) => (g.id === id ? { ...g, favorite: !g.favorite } : g)));

  const playGame = (g: InstalledGame) => {
    // No site ainda não abre o emulador: registra o uso e avisa sem fingir.
    updateGames((prev) =>
      prev.map((x) => (x.id === g.id ? { ...x, lastPlayedAt: new Date().toISOString() } : x)),
    );
    launchGame(g);
  };

  const removeGame = (id: string) => {
    updateGames((prev) => prev.filter((g) => g.id !== id));
    setPendingDelete(null);
  };

  useEffect(() => {
    setGames(demo ? demoInstalledGames() : loadInstalledGames());
    setLoaded(true);
  }, [demo]);

  // ?ordenar= muda com a página aberta (link de outra tela): acompanha.
  // Sem o parâmetro, mantém a escolha feita nos botões Recentes/A-Z.
  useEffect(() => {
    if (ordenar) setSort(ordenar === "az" ? "az" : "recent");
  }, [ordenar]);

  // Esc fecha a confirmação de remoção, sem remover; Tab preso nela.
  const deleteDialogRef = useModalFocus({
    open: pendingDelete !== null,
    onClose: () => setPendingDelete(null),
  });

  // Um console só no filtro, mesmo com grafias diferentes na lista
  // ("PS2" e "PlayStation 2" são a mesma prateleira).
  const consoles = useMemo(
    () =>
      Array.from(new Set(games.map((g) => shortConsoleName(g.console)))).sort((a, b) =>
        a.localeCompare(b, "pt-BR"),
      ),
    [games],
  );
  // Filtro de um console que saiu da lista (removeu o último jogo dele)
  // volta pra "todos" em vez de esconder tudo com o select em branco.
  const effectiveConsoleFilter = consoles.includes(consoleFilter) ? consoleFilter : "all";

  const visible = useMemo(() => {
    const q = normalizeSearch(query);
    const filtered = games.filter(
      (g) =>
        (effectiveConsoleFilter === "all" ||
          shortConsoleName(g.console) === effectiveConsoleFilter) &&
        (!favoritesOnly || g.favorite) &&
        (!q || normalizeSearch(g.title).includes(q)),
    );
    return [...filtered].sort((a, b) => {
      if (sort === "az") return a.title.localeCompare(b.title, "pt-BR");
      // Recentes: último jogo, ou a instalação pra quem nunca jogou
      // (o recém-baixado não cai pro fim da prateleira).
      const recency = (g: InstalledGame) => {
        const time = Date.parse(g.lastPlayedAt ?? g.installedAt ?? "");
        return Number.isFinite(time) ? time : -Infinity;
      };
      const byRecency = recency(b) - recency(a);
      return byRecency !== 0 && !Number.isNaN(byRecency) ? byRecency : 0;
    });
  }, [games, query, effectiveConsoleFilter, favoritesOnly, sort]);

  // O jogo baixando aparece na prateleira do console dele, depois dos
  // instalados, respeitando os filtros. Ao terminar ele entra de
  // verdade e o aviso "Pronto pra jogar" assume, sem duplicar.
  const downloadingGame: InstalledGame = {
    id: DOWNLOAD_GAME_ID,
    title: DOWNLOAD_GAME_NAME,
    console: DOWNLOAD_GAME_CONSOLE,
    cover: DOWNLOAD_COVER,
  };
  const queryText = normalizeSearch(query);
  const showDownloading =
    downloadActive &&
    !demo &&
    !games.some((g) => g.id === DOWNLOAD_GAME_ID) &&
    !favoritesOnly &&
    (effectiveConsoleFilter === "all" ||
      effectiveConsoleFilter === shortConsoleName(DOWNLOAD_GAME_CONSOLE)) &&
    (!queryText || normalizeSearch(DOWNLOAD_GAME_NAME).includes(queryText));
  const visibleAll = showDownloading ? [...visible, downloadingGame] : visible;

  // Selecionado: o do hover/foco; sem nenhum, o último jogado.
  const lastPlayed = useMemo(() => {
    const played = visible.filter((g) => g.lastPlayedAt);
    if (played.length > 0) {
      return [...played].sort(
        (a, b) => Date.parse(b.lastPlayedAt ?? "") - Date.parse(a.lastPlayedAt ?? ""),
      )[0];
    }
    return visible[0] ?? (showDownloading ? downloadingGame : null);
    // downloadingGame é recriado a cada render; o id/capa são constantes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, showDownloading]);
  const selected = visibleAll.find((g) => g.id === activeId) ?? lastPlayed ?? null;

  // Antes de ler o localStorage não afirma que está vazio (flash do
  // EmptyState / contagem 0 a cada entrada na tela).
  if (!loaded) {
    return (
      <div className="px-6 pt-10 lg:px-8">
        <h1 className="text-4xl font-black tracking-tight">Meus jogos</h1>
      </div>
    );
  }

  // Vazio de verdade: sem instalados e sem download em andamento. Com
  // download ativo mas filtrado (busca/favoritos), fica a tela com os
  // filtros pra pessoa conseguir desfazer o filtro.
  if (games.length === 0 && (demo || !downloadActive)) {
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
    <div className="relative isolate min-h-dvh overflow-x-clip px-6 pt-10 pb-16 lg:px-8">
      <ShelfBackdrop cover={selected?.cover ?? null} />
      <div className="relative z-10">
        <div className="flex flex-wrap items-center gap-4">
          <h1 className="text-4xl font-black tracking-tight">
            Meus jogos{" "}
            <span className="align-super text-base font-semibold text-muted-foreground">
              {games.length}
            </span>
          </h1>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {(games.length > 1 || effectiveConsoleFilter !== "all") && (
              <label className="relative">
                <span className="sr-only">Filtrar por console</span>
                <select
                  value={effectiveConsoleFilter}
                  onChange={(e) => setConsoleFilter(e.target.value)}
                  className="h-10 appearance-none rounded-xl bg-card pr-9 pl-4 text-sm font-medium focus:ring-2 focus:ring-ring focus:outline-none"
                >
                  <option value="all">Todos os consoles</option>
                  {consoles.map((c) => (
                    <option key={c} value={c}>
                      {fullConsoleName(c)}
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

        {visibleAll.length === 0 ? (
          <p className="mt-10 text-muted-foreground">Nenhum jogo encontrado com esses filtros.</p>
        ) : (
          <GameShelves
            games={visibleAll}
            downloading={showDownloading}
            justInstalledId={justInstalledId}
            selectedId={selected?.id ?? null}
            onActivate={setActiveId}
            onDeactivate={(id) => setActiveId((current) => (current === id ? null : current))}
            onPlay={playGame}
            onToggleFavorite={toggleFavorite}
            onRemove={setPendingDelete}
          />
        )}
      </div>

      {pendingDelete && (
        <div
          ref={deleteDialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label={`Remover ${pendingDelete.title}`}
          className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm outline-none"
          onClick={() => setPendingDelete(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border border-white/10 bg-card p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold">Remover {pendingDelete.title}?</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Ele sai de Meus jogos e deixa de aparecer como instalado neste launcher.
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
