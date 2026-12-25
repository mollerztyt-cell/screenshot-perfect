import { useEffect, useRef, useState, type CSSProperties, type SyntheticEvent } from "react";
import { Play } from "lucide-react";
import { toast } from "sonner";
import Image from "@/components/arena/image";
import {
  BP_LAUNCH_MS,
  BpLaunch,
  CONSOLE_MOOD,
  consoleTint,
} from "@/components/arena/big-picture/bp-cinema";
import { playBpSound } from "@/lib/big-picture-sounds";
import { consoleLogos } from "@/lib/console-logos";
import { consoleLibraries, consoles } from "@/lib/data";
import { recentlyPlayedGames, relativePlayedLabel, shortConsoleName } from "@/lib/home";
import type { InstalledGame } from "@/lib/installed-games";
import { formatPlayMinutes } from "@/lib/profile-page";
import { cn } from "@/lib/utils";
import "./moments.css";

/**
 * Os quatro momentos de nostalgia do Vyron, um por lugar:
 * 1. Jogar: o disco (ou cartucho) sai da capa e gira.
 * 2. Downloads: o disco vai sendo gravado de dentro pra fora.
 * 3. Página do console: a luz do console acende e nenhuma capa fica vazia.
 * 4. Perfil: os saves guardados num memory card.
 */

/** Aceita a chave ("PS2") ou o nome por extenso ("PlayStation 2"). */
function consoleKey(name: string): string {
  if (consoleLibraries[name]) return name;
  return Object.keys(consoleLibraries).find((key) => consoleLibraries[key]?.title === name) ?? name;
}

/** Cor do console: a do Big Picture; fora dela, a cor da grade. Branco vira o roxo padrão. */
function tintFor(name: string): string {
  const key = consoleKey(name);
  if (CONSOLE_MOOD[key]) return consoleTint(key);
  const color = consoles.find((c) => c.name === key)?.color;
  return color && !/^#f{3,6}$/i.test(color) ? color : consoleTint(undefined);
}

/** Capa que não carregou some, e fica o desenho que está atrás dela. */
export function hideBroken(event: SyntheticEvent<HTMLImageElement>) {
  event.currentTarget.style.display = "none";
}

/* ------------------------------------------------------------------ */
/* 1. Jogar                                                             */
/* ------------------------------------------------------------------ */

const LAUNCH_EVENT = "vyron:launch-game";

/** Chame no lugar do aviso: a tela de abertura cobre tudo e avisa no fim. */
export function launchGame(game: InstalledGame): void {
  window.dispatchEvent(new CustomEvent<InstalledGame>(LAUNCH_EVENT, { detail: game }));
}

/** Fica uma vez só no __root. O app de Windows abre o jogo no fim dela. */
export function GameLaunchHost() {
  const [game, setGame] = useState<InstalledGame | null>(null);
  const openRef = useRef(false);

  useEffect(() => {
    const onLaunch = (event: Event) => {
      // Clique duplo não recomeça a abertura.
      if (openRef.current) return;
      openRef.current = true;
      playBpSound("launch");
      setGame((event as CustomEvent<InstalledGame>).detail);
    };
    window.addEventListener(LAUNCH_EVENT, onLaunch);
    return () => window.removeEventListener(LAUNCH_EVENT, onLaunch);
  }, []);

  useEffect(() => {
    if (!game) return;
    const close = () => {
      openRef.current = false;
      setGame(null);
    };
    const id = window.setTimeout(() => {
      close();
      const bridge = (window as { vyronDesktop?: { emulators?: { launchGame: (g: { id: string; console: string }) => Promise<unknown> } } })
        .vyronDesktop?.emulators;
      if (!bridge) {
        toast.info(`${game.title} abre pelo app Windows do Vyron`, {
          description: "Nesta versão web o jogo ainda não inicia daqui.",
        });
        return;
      }
      bridge.launchGame({ id: game.id, console: game.console }).catch((error: Error) =>
        toast.error(`Não consegui abrir ${game.title}`, { description: error.message }),
      );
    }, BP_LAUNCH_MS);
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      close();
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [game]);

  if (!game) return null;
  return (
    <div className="vm-launch">
      <BpLaunch game={game} />
      <p className="vm-launch-hint">Esc cancela</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Disco sendo gravado                                               */
/* ------------------------------------------------------------------ */

/** Raio do miolo e da borda gravável, em % do raio do disco. */
const BURN_FROM = 30;
const BURN_TO = 96;

/**
 * Um disco de verdade grava de dentro pra fora, e a área cresce com o
 * quadrado do raio: por isso a raiz, e não uma regra de três.
 */
function burnRadius(pct: number): number {
  const p = Math.min(1, Math.max(0, pct / 100));
  return Math.sqrt(BURN_FROM ** 2 + p * (BURN_TO ** 2 - BURN_FROM ** 2));
}

export function BurningDisc({
  cover,
  title,
  pct,
  paused,
  done,
}: {
  cover: string;
  title: string;
  pct: number;
  paused: boolean;
  done: boolean;
}) {
  return (
    <div
      className={cn("vm-burn", paused && "vm-burn-paused", done && "vm-burn-done")}
      style={{ "--vm-burn": `${burnRadius(done ? 100 : pct).toFixed(2)}%` } as CSSProperties}
    >
      <span className="vm-burn-slide" aria-hidden="true">
        <span className="vm-burn-disc">
          <Image src={cover} alt="" priority onError={hideBroken} className="vm-burn-art" />
          <span className="vm-burn-edge" />
          <span className="vm-burn-shine" />
          <span className="vm-burn-hole" />
        </span>
      </span>
      <Image src={cover} alt={title} priority onError={hideBroken} className="vm-burn-cover" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Página do console                                                 */
/* ------------------------------------------------------------------ */

/** Fundo da página do console: a luz dele acende quando a página abre. */
export function ConsoleLight({ title }: { title: string }) {
  return (
    <div
      key={title}
      aria-hidden="true"
      className="vm-light"
      style={{ "--vm-tint": tintFor(title) } as CSSProperties}
    />
  );
}

/** Logo do console no lugar do nome escrito; sem logo, fica o nome. */
export function ConsoleTitleMark({ title }: { title: string }) {
  const logo = consoleLogos[consoleKey(title)];
  const [failed, setFailed] = useState(false);
  if (!logo || failed) return <>{title}</>;
  return (
    <Image
      src={logo.src}
      alt={title}
      priority
      onError={() => setFailed(true)}
      className={cn("vm-title-logo", logo.blend && "mix-blend-screen")}
    />
  );
}

/** "Desde 2000", ou null se o ano não está na lista. */
export function consoleSinceLabel(title: string): string | null {
  const year = CONSOLE_MOOD[consoleKey(title)]?.year;
  return year ? `Desde ${year}` : null;
}

/**
 * Caixinha desenhada com o nome do jogo. Vai ATRÁS da capa: aparece
 * enquanto a imagem carrega e fica no lugar dela se a imagem falhar.
 */
export function CoverCase({ title, console: consoleName }: { title: string; console: string }) {
  return (
    <span
      aria-hidden="true"
      className="vm-case"
      style={{ "--vm-tint": tintFor(consoleName) } as CSSProperties}
    >
      <span className="vm-case-console">{shortConsoleName(consoleName)}</span>
      <span className="vm-case-title">{title}</span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Memory card                                                       */
/* ------------------------------------------------------------------ */

const CARD_BLOCKS = 15;

export function MemoryCard({
  games,
  onPlay,
}: {
  games: InstalledGame[];
  onPlay: (game: InstalledGame) => void;
}) {
  const saves = recentlyPlayedGames(games, CARD_BLOCKS);
  const total = recentlyPlayedGames(games, Number.MAX_SAFE_INTEGER).length;
  const [pickedId, setPickedId] = useState<string | null>(null);
  const picked = saves.find((game) => game.id === pickedId) ?? saves[0];

  return (
    <div className="vm-card">
      <div className="vm-card-body">
        <div className="vm-card-top">
          <span className="vm-card-name">Memory card</span>
          <span className="vm-card-count">
            {saves.length} de {CARD_BLOCKS} blocos
          </span>
        </div>
        <div className="vm-card-grid">
          {Array.from({ length: CARD_BLOCKS }, (_, index) => {
            const save = saves[index];
            if (!save) return <span key={index} className="vm-block" aria-hidden="true" />;
            const active = save.id === picked?.id;
            return (
              <button
                key={save.id}
                type="button"
                aria-label={`Save de ${save.title}`}
                aria-pressed={active}
                onPointerEnter={() => setPickedId(save.id)}
                onFocus={() => setPickedId(save.id)}
                onClick={() => setPickedId(save.id)}
                className={cn("vm-block vm-block-save", active && "vm-block-active")}
              >
                <CoverCase title={save.title} console={save.console} />
                <Image cover src={save.cover} alt="" onError={hideBroken} className="vm-block-art" />
              </button>
            );
          })}
        </div>
        <span className="vm-card-pins" aria-hidden="true" />
      </div>

      {picked ? (
        <div className="vm-card-info">
          <p className="vm-card-console">{picked.console}</p>
          <p className="vm-card-title">{picked.title}</p>
          <p className="vm-card-meta">
            {relativePlayedLabel(picked.lastPlayedAt)}
            {picked.playMinutes ? ` · ${formatPlayMinutes(picked.playMinutes)} de jogo` : ""}
          </p>
          <button type="button" onClick={() => onPlay(picked)} className="vm-card-play">
            <Play className="size-4 fill-current" aria-hidden="true" />
            Continuar
          </button>
          {total > CARD_BLOCKS ? (
            <p className="vm-card-more">
              Os {CARD_BLOCKS} saves mais recentes. Os outros estão em Meus jogos.
            </p>
          ) : null}
        </div>
      ) : (
        <div className="vm-card-info">
          <p className="vm-card-title">Cartão vazio</p>
          <p className="vm-card-meta">Jogue alguma coisa e o primeiro save aparece aqui.</p>
        </div>
      )}
    </div>
  );
}
