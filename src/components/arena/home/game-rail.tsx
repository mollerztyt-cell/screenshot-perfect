"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Heart } from "lucide-react";
import { Link } from "@tanstack/react-router";
import Image from "@/components/arena/image";
import { FirstConsolePicker } from "@/components/arena/home/first-console";
import { CoverCase, hideBroken } from "@/components/arena/moments/moments";
import { consoleLibraries, newArrivals, type Game } from "@/lib/data";
import {
  HOME_HEART_CONSOLE_EVENT,
  HOME_INSTALLED_GAMES_EVENT,
  fromYourTimeSubtitle,
  heartConsolePersisted,
  homeRailTabLabel,
  recentlyPlayedGames,
  relativePlayedLabel,
  resolveHomeRailTab,
  shortConsoleName,
  type HomeRailTab,
} from "@/lib/home";
import {
  INSTALLED_GAMES_STORAGE_KEY,
  loadInstalledGames,
  type InstalledGame,
} from "@/lib/installed-games";
import { saveProfileConsole, useProfileIdentity } from "@/lib/profile";
import { cn } from "@/lib/utils";

const SKIP_KEY = "vyron.first-console-skipped";
const TAB_KEY = "vyron.home-rail-tab";

/**
 * Bloco 3 do Início — um só:
 * - sem console do coração e sem pular: o cartão "Qual foi seu
 *   primeiro console?" ocupa este lugar;
 * - senão: uma fileira só, com as abas do console escolhido,
 *   "Recém-chegados" e "Memory card" (lembra a última aba usada).
 */
export function HomeRailBlock() {
  const identity = useProfileIdentity();
  const [skipped, setSkipped] = useState<boolean | null>(null);
  const [tab, setTab] = useState<HomeRailTab | null>(null);
  const [tempoGames, setTempoGames] = useState<Game[]>([]);
  const [tempoFailed, setTempoFailed] = useState(false);
  const [tempoLoading, setTempoLoading] = useState(false);
  // Escolha que não coube no storage vale nesta visita (ver home.ts).
  const [localConsole, setLocalConsole] = useState("");
  const [pickerFocus, setPickerFocus] = useState(false);
  const [memoryGames, setMemoryGames] = useState<InstalledGame[]>([]);
  const scroller = useRef<HTMLDivElement>(null);
  const tempoTabRef = useRef<HTMLButtonElement>(null);
  const chegadosTabRef = useRef<HTMLButtonElement>(null);
  const memoryTabRef = useRef<HTMLButtonElement>(null);
  const focusTabRef = useRef<HomeRailTab | null>(null);

  const heartConsole = identity.console || localConsole;
  const library = heartConsole ? consoleLibraries[heartConsole] : undefined;

  useEffect(() => {
    let wasSkipped = false;
    let storedTab: string | null = null;
    try {
      wasSkipped = window.localStorage.getItem(SKIP_KEY) === "1";
      storedTab = window.localStorage.getItem(TAB_KEY);
    } catch {
      // sem storage, vale o padrão desta visita
    }
    setMemoryGames(recentlyPlayedGames(loadInstalledGames(), 12));
    setSkipped(wasSkipped);
    setTab((current) => current ?? resolveHomeRailTab(storedTab, Boolean(heartConsole)));
    // Jogar na faixa do perfil (ou em outra aba) atualiza o memory
    // card na hora, sem esperar recarregar a página.
    const reloadMemory = () =>
      setMemoryGames(recentlyPlayedGames(loadInstalledGames(), 12));
    const onStorage = (event: StorageEvent) => {
      if (event.key === INSTALLED_GAMES_STORAGE_KEY) reloadMemory();
    };
    const onHeartConsole = (event: Event) => {
      const name = (event as CustomEvent<string>).detail;
      if (typeof name === "string") setLocalConsole(name);
    };
    window.addEventListener(HOME_INSTALLED_GAMES_EVENT, reloadMemory);
    window.addEventListener(HOME_HEART_CONSOLE_EVENT, onHeartConsole);
    window.addEventListener("storage", onStorage);
    // O selo "há X h" do memory card acompanha o relógio.
    const tick = window.setInterval(reloadMemory, 60_000);
    return () => {
      window.removeEventListener(HOME_INSTALLED_GAMES_EVENT, reloadMemory);
      window.removeEventListener(HOME_HEART_CONSOLE_EVENT, onHeartConsole);
      window.removeEventListener("storage", onStorage);
      window.clearInterval(tick);
    };
    // Só na entrada: depois quem manda é o clique/lembrança da aba.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Jogos do console do coração, sob demanda.
  useEffect(() => {
    let cancelled = false;
    setTempoGames([]);
    setTempoFailed(false);
    if (!heartConsole) {
      setTempoLoading(false);
      return;
    }
    if (!library) {
      setTempoLoading(false);
      setTempoFailed(true);
      return;
    }
    setTempoLoading(true);
    library
      .load()
      .then((loaded) => {
        if (!cancelled) setTempoGames(loaded.slice(0, 12));
      })
      .catch(() => {
        if (!cancelled) setTempoFailed(true);
      })
      .finally(() => {
        if (!cancelled) setTempoLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [heartConsole, library]);

  // Depois de escolher/pular, o foco vai pra aba que abriu.
  useEffect(() => {
    if (!focusTabRef.current || tab !== focusTabRef.current) return;
    const target =
      tab === "tempo"
        ? tempoTabRef.current
        : tab === "memory"
          ? memoryTabRef.current
          : chegadosTabRef.current;
    if (target) {
      focusTabRef.current = null;
      target.focus();
    }
  }, [tab, skipped, heartConsole]);

  const pickTab = (next: HomeRailTab) => {
    // Abrir o memory card relê a lista: nada de ordem/tempo velhos
    // se algo mexeu nos instalados sem avisar esta tela.
    if (next === "memory") {
      setMemoryGames(recentlyPlayedGames(loadInstalledGames(), 12));
    }
    setTab(next);
    scroller.current?.scrollTo({ left: 0 });
    try {
      window.localStorage.setItem(TAB_KEY, next);
    } catch {
      // lembrar a aba é só um carinho; sem storage, segue a visita
    }
  };

  const chooseConsole = (name: string) => {
    try {
      window.localStorage.removeItem(SKIP_KEY);
      window.localStorage.setItem(TAB_KEY, "tempo");
    } catch {
      // segue só com a gravação do perfil
    }
    setSkipped(false);
    setPickerFocus(false);
    focusTabRef.current = "tempo";
    setTab("tempo");
    saveProfileConsole(name);
    // Sem storage a identidade não muda e o cartão de escolha
    // voltaria na hora, em loop: guarda a escolha nesta visita.
    if (!heartConsolePersisted(name)) {
      setLocalConsole(name);
      window.dispatchEvent(new CustomEvent(HOME_HEART_CONSOLE_EVENT, { detail: name }));
    }
  };

  const skip = () => {
    setPickerFocus(false);
    setSkipped(true);
    focusTabRef.current = "chegados";
    pickTab("chegados");
    try {
      window.localStorage.setItem(SKIP_KEY, "1");
    } catch {
      // pular vale ao menos nesta visita
    }
  };

  const reopenPicker = () => {
    try {
      window.localStorage.removeItem(SKIP_KEY);
    } catch {
      // reabre ao menos nesta visita
    }
    setPickerFocus(true);
    setSkipped(false);
  };

  const scroll = (dir: 1 | -1) => {
    const rail = scroller.current;
    if (!rail) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    rail.scrollBy({
      left: dir * Math.max(212, rail.clientWidth - 212),
      behavior: reduceMotion ? "instant" : "smooth",
    });
  };

  // Altura reservada enquanto lê o storage: a página não pula.
  if (skipped === null || tab === null) {
    return <div aria-hidden="true" className="h-[408px]" />;
  }

  if (!heartConsole && !skipped) {
    return (
      <FirstConsolePicker onChoose={chooseConsole} onSkip={skip} focusHeading={pickerFocus} />
    );
  }

  const tempo = tab === "tempo";
  const memory = tab === "memory";
  const games = tempo ? tempoGames : newArrivals;
  const subtitle = memory
    ? "Jogos jogados recentemente, guardados no memory card."
    : tempo
      ? heartConsole
        ? fromYourTimeSubtitle(heartConsole, library?.title ?? heartConsole)
        : "Escolha seu primeiro console e os jogos dele aparecem aqui."
      : "O que acabou de chegar no catálogo.";

  return (
    <section aria-label="Jogos em destaque">
      <div className="flex flex-wrap items-center gap-3 xl:flex-nowrap">
        <div
          role="tablist"
          aria-label="Fileira de jogos"
          className="flex shrink-0 rounded-full border border-white/10 bg-card/60 p-1 backdrop-blur"
        >
          <button
            ref={tempoTabRef}
            type="button"
            role="tab"
            id="aba-do-seu-tempo"
            aria-selected={tempo}
            aria-controls="painel-fileira"
            onClick={() => pickTab("tempo")}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-bold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
              tempo ? "bg-primary text-primary-foreground" : "text-white/65 hover:text-white",
            )}
          >
            {homeRailTabLabel(heartConsole)}
          </button>
          <button
            ref={chegadosTabRef}
            type="button"
            role="tab"
            id="aba-recem-chegados"
            aria-selected={tab === "chegados"}
            aria-controls="painel-fileira"
            onClick={() => pickTab("chegados")}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-bold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
              tab === "chegados"
                ? "bg-primary text-primary-foreground"
                : "text-white/65 hover:text-white",
            )}
          >
            Recém-chegados
          </button>
          <button
            ref={memoryTabRef}
            type="button"
            role="tab"
            id="aba-memory-card"
            aria-selected={memory}
            aria-controls="painel-fileira"
            onClick={() => pickTab("memory")}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-bold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
              memory ? "bg-primary text-primary-foreground" : "text-white/65 hover:text-white",
            )}
          >
            Memory card
          </button>
        </div>

        {/* Subtítulo na mesma linha das abas: trocar de aba não empurra
            as capas nem move a página. O espaço fica reservado mesmo
            quando não há texto (console novo), e some em tela estreita. */}
        <span
          aria-hidden={subtitle ? undefined : true}
          className="hidden min-w-0 flex-1 truncate text-sm text-muted-foreground xl:block"
        >
          {subtitle ?? ""}
        </span>

        {tempo && heartConsole ? (
          <Link
            to="/consoles"
            search={{ console: heartConsole }}
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-card/60 px-4 py-2.5 text-sm font-bold transition-colors duration-200 hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Ver o console
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        ) : null}
        {!heartConsole ? (
          <button
            type="button"
            onClick={reopenPicker}
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-card/60 px-4 py-2.5 text-sm font-bold text-white/75 transition-colors duration-200 hover:border-primary/50 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Heart className="size-4 text-violet-300" aria-hidden="true" />
            Escolher meu primeiro console
          </button>
        ) : null}

        <div className="ml-auto flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => scroll(-1)}
            aria-label="Anterior"
            className="flex size-10 items-center justify-center rounded-full border border-border bg-card/60 transition-colors duration-200 hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => scroll(1)}
            aria-label="Próximo"
            className="flex size-10 items-center justify-center rounded-full border border-border bg-card/60 transition-colors duration-200 hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        id="painel-fileira"
        role="tabpanel"
        className="h-[362px]"
        aria-labelledby={tempo ? "aba-do-seu-tempo" : memory ? "aba-memory-card" : "aba-recem-chegados"}
      >
        {memory ? (
          memoryGames.length === 0 ? (
            <p className="mt-1 flex h-[358px] items-center justify-center rounded-[22px] border border-white/10 bg-card/50 px-6 text-center text-sm text-muted-foreground">
              Nenhum jogo jogado ainda — o memory card está vazio.
            </p>
          ) : (
            <div
              ref={scroller}
              className="no-scrollbar -mx-2 mt-1 flex snap-x snap-proximity scroll-pl-2 gap-4 overflow-x-auto overscroll-x-contain px-2 pb-2 pt-3 [scrollbar-width:none]"
            >
              {memoryGames.map((game, i) => (
                <RailCard
                  key={`memory-${game.id}`}
                  game={{
                    id: game.id,
                    title: game.title.replace(/\s*\(Dublado\)\s*\(BR\)\s*$/i, ""),
                    cover: game.cover,
                    badge: relativePlayedLabel(game.lastPlayedAt),
                    platform: game.console,
                  }}
                  priority={i < 6}
                  memory
                />
              ))}
            </div>
          )
        ) : tempo && !heartConsole ? (
          <div className="mt-1 flex h-[358px] flex-col items-center justify-center gap-3 rounded-[22px] border border-dashed border-white/12 bg-card/40 px-6 text-center">
            <Heart className="size-7 text-violet-300" aria-hidden="true" />
            <p className="max-w-sm text-sm text-muted-foreground">
              Qual foi seu primeiro console? A gente separa os jogos do seu tempo aqui.
            </p>
            <button
              type="button"
              onClick={reopenPicker}
              className="rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/30 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Escolher meu primeiro console
            </button>
          </div>
        ) : tempo && tempoFailed ? (
          <p className="mt-1 flex h-[358px] items-center justify-center rounded-[22px] border border-white/10 bg-card/50 px-6 text-center text-sm text-muted-foreground">
            Não deu pra carregar os jogos desse console agora.
          </p>
        ) : tempo && games.length === 0 ? (
          <p className="mt-1 flex h-[358px] items-center justify-center rounded-[22px] border border-white/10 bg-card/50 px-6 text-center text-sm text-muted-foreground">
            Nenhum jogo desse console ainda.
          </p>
        ) : tempo && tempoLoading ? (
          <div className="-mx-2 mt-1 flex gap-4 overflow-hidden px-2 pt-3" aria-hidden="true">
            {Array.from({ length: 7 }, (_, i) => (
              <div key={i} className="w-[194px] shrink-0">
                <div className="aspect-[183/277] animate-pulse rounded-xl bg-white/5 motion-reduce:animate-none" />
                <div className="mt-2 h-5 w-3/4 animate-pulse rounded bg-white/5 motion-reduce:animate-none" />
                <div className="mt-1.5 h-3 w-1/2 animate-pulse rounded bg-white/5 motion-reduce:animate-none" />
              </div>
            ))}
          </div>
        ) : (
          <div
            ref={scroller}
            className="no-scrollbar -mx-2 mt-1 flex snap-x snap-proximity scroll-pl-2 gap-4 overflow-x-auto overscroll-x-contain px-2 pb-2 pt-3 [scrollbar-width:none]"
          >
            {games.map((game, i) => (
              <RailCard
                key={`${tab}-${game.id}`}
                game={game}
                priority={i < 6}
                consoleName={tempo ? heartConsole : consoleNameForPlatform(game.platform)}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * Capa da fileira: título, console (nome curto) e etiqueta embaixo da
 * arte, nunca sobre ela.
 */
/** Nome do console na grade a partir do título ("PlayStation 5" -> "PS5"). */
function consoleNameForPlatform(platform: string): string | undefined {
  if (consoleLibraries[platform]) return platform;
  return Object.entries(consoleLibraries).find(([, def]) => def.title === platform)?.[0];
}

function RailCard({
  game,
  priority,
  memory = false,
  consoleName: libraryConsole,
}: {
  game: Game;
  priority: boolean;
  memory?: boolean;
  /** Console da biblioteca onde o jogo mora: o clique abre o detalhe dele. */
  consoleName?: string;
}) {
  const premium = game.badge === "Stars Pack";
  const consoleName = shortConsoleName(game.platform);
  return (
    <Link
      to={memory ? "/meus-jogos" : "/consoles"}
      search={
        memory
          ? { ordenar: "recentes" as const }
          : libraryConsole
            ? { console: libraryConsole, jogo: game.id }
            : undefined
      }
      aria-label={`${game.title}, ${game.badge}, ${game.platform}`}
      className="group rise-in w-[194px] shrink-0 snap-start rounded-xl text-left focus-visible:outline-none"
    >
      <span
        className="relative block aspect-[183/277] overflow-hidden rounded-xl ring-2 ring-transparent transform-gpu transition-[transform,box-shadow] duration-200 ease-out motion-reduce:transition-none motion-safe:group-hover:-translate-y-1 group-hover:shadow-2xl group-hover:shadow-primary/20 group-hover:ring-primary group-focus-visible:ring-primary"
      >
        <CoverCase title={game.title} console={game.platform} />
        <Image
          cover
          src={game.cover}
          alt=""
          fill
          sizes="194px"
          style={
            game.cropTop
              ? {
                  transform: `scale(${1 / (1 - game.cropTop)}) translateY(${-game.cropTop * 50}%)`,
                }
              : undefined
          }
          className="object-cover"
          priority={priority}
          onError={hideBroken}
        />
      </span>
      <span className="relative block pt-2">
        <span className="block truncate text-sm font-bold leading-5 text-white">
          {game.title}
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-full left-0 z-20 mb-1 w-max max-w-[220px] rounded-lg bg-black/90 px-2 py-1 text-xs font-bold leading-snug text-white opacity-0 shadow-xl transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
        >
          {game.title}
        </span>
        <span className="block truncate text-xs">
          {memory ? (
            <>
              <span className="text-white/60">{consoleName} · </span>
              <span className="font-semibold text-violet-300">{game.badge}</span>
            </>
          ) : (
            <>
              <span
                className={premium ? "font-semibold text-[#ff7ab0]" : "font-semibold text-emerald-400"}
              >
                {game.badge}
              </span>
              <span className="text-white/60"> · {consoleName}</span>
            </>
          )}
        </span>
      </span>
    </Link>
  );
}
