"use client";

import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from "react";
import { ChevronLeft, ChevronRight, Heart } from "lucide-react";
import Image from "@/components/arena/image";
import { CONSOLE_MOOD } from "@/components/arena/big-picture/bp-cinema";
import { classicsOf, splitTitle } from "@/components/arena/consoles/classics";
import {
  CONSOLE_EXTRA,
  CONSOLE_PHOTOS,
  SQUARE_COVERS,
  photoRatio,
  photoUrl,
  type ConsolePhoto,
} from "@/components/arena/consoles/console-hardware";
import { CoverCase, hideBroken } from "@/components/arena/moments/moments";
import { consoleLogos } from "@/lib/console-logos";
import { isHeartConsole, type ConsoleEra } from "@/lib/console-timeline";
import { consoleLibraries, type ConsoleLogo, type Game } from "@/lib/data";
import { cn } from "@/lib/utils";
import "./console-showroom.css";

/**
 * Vitrine: a tela de escolher o console.
 * O aparelho em foco enche a tela com a luz dele; embaixo, a prateleira
 * com todos, na ordem das épocas. Mouse em cima mostra, clique entra.
 * Setas, roda do mouse e as épocas do topo andam pela prateleira.
 */

const HOVER_MS = 130;
const WHEEL_STEP = 60;
const WHEEL_REST_MS = 110;
const ENTER_MS = 300;

function moodOf(name: string): { tint: string; year?: number | undefined } {
  return CONSOLE_MOOD[name] ?? CONSOLE_EXTRA[name] ?? { tint: "#6d3bd1" };
}

function titleOf(name: string): string {
  return consoleLibraries[name]?.title ?? name;
}

/** Em pé (PS2, PS5, Game Boy) a foto aparece estreita: baixa menor. */
function photoSet(photo: ConsolePhoto): { src: string; srcSet: string; sizes: string } {
  const [small, big] = photoRatio(photo) < 1.1 ? ([500, 960] as const) : ([960, 1280] as const);
  const src = photoUrl(photo, small);
  const large = photoUrl(photo, big);
  return {
    src,
    srcSet: src === large ? "" : `${src} ${small}w, ${large} ${big}w`,
    sizes: small === 500 ? "26vw" : "46vw",
  };
}

function preload(name: string | undefined) {
  const photo = name ? CONSOLE_PHOTOS[name] : undefined;
  if (!photo) return;
  const { src, srcSet, sizes } = photoSet(photo);
  const img = new window.Image();
  img.sizes = sizes;
  if (srcSet) img.srcset = srcSet;
  img.src = src;
}

/** Foto recortada na borda do aparelho: ele encosta mesmo no chão. */
function Hardware({
  photo,
  size,
  className,
  onError,
}: {
  photo: ConsolePhoto;
  size: "shelf" | "stage";
  className?: string;
  onError: () => void;
}) {
  const [sharp, setSharp] = useState(size === "shelf");
  const [l, t, r, b] = photo.trim;
  const zoomX = 100 / (100 - l - r);
  const zoomY = 100 / (100 - t - b);
  const thumb = photoUrl(photo, 250);
  const full = size === "stage" ? photoSet(photo) : null;
  return (
    <span
      className={cn("cs-photo", className)}
      style={{ "--cs-ratio": photoRatio(photo).toFixed(3) } as CSSProperties}
    >
      <img
        src={full?.src ?? thumb}
        srcSet={full?.srcSet || undefined}
        sizes={full?.sizes}
        alt=""
        draggable={false}
        decoding="async"
        onLoad={() => setSharp(true)}
        onError={onError}
        style={{
          left: `${-l * zoomX}%`,
          top: `${-t * zoomY}%`,
          width: `${100 * zoomX}%`,
          height: `${100 * zoomY}%`,
          // A miniatura da prateleira já está na memória: segura o lugar.
          backgroundImage: sharp ? undefined : `url("${thumb}")`,
          filter: photo.white ? "url(#cs-no-white)" : undefined,
        }}
      />
    </span>
  );
}

function Logo({ console: c, className }: { console: ConsoleLogo; className?: string }) {
  const logo = consoleLogos[c.name];
  const [failed, setFailed] = useState(false);
  if (!logo || failed) return <span className="cs-wordmark">{titleOf(c.name)}</span>;
  return (
    <img
      src={logo.src}
      alt=""
      draggable={false}
      decoding="async"
      onError={() => setFailed(true)}
      className={cn(className, logo.blend && "mix-blend-screen")}
    />
  );
}

const ShelfItem = memo(function ShelfItem({
  console: c,
  index,
  era,
  focused,
  heart,
  load,
  onPeek,
  onPick,
}: {
  console: ConsoleLogo;
  index: number;
  /** Nome da época, só no primeiro console dela. */
  era: string | undefined;
  focused: boolean;
  heart: boolean;
  load: boolean;
  onPeek: (index: number | null) => void;
  onPick: (index: number, touch: boolean) => void;
}) {
  const [broken, setBroken] = useState(false);
  const photo = broken ? undefined : CONSOLE_PHOTOS[c.name];
  const { tint, year } = moodOf(c.name);
  const title = titleOf(c.name);
  return (
    <li className="cs-item" data-era-start={era ? "" : undefined}>
      {era && (
        <span aria-hidden="true" className="cs-era">
          {era}
        </span>
      )}
      <button
        type="button"
        data-shelf-index={index}
        tabIndex={focused ? 0 : -1}
        aria-current={focused ? "true" : undefined}
        aria-label={[title, year, heart ? "seu console do coração" : null]
          .filter(Boolean)
          .join(", ")}
        className="cs-item-button"
        style={{ "--cs-tint": tint } as CSSProperties}
        onPointerMove={(event: ReactPointerEvent) => {
          // Prateleira que anda embaixo do mouse parado não conta.
          if (event.pointerType === "touch" || (!event.movementX && !event.movementY)) return;
          onPeek(index);
        }}
        onPointerLeave={() => onPeek(null)}
        onClick={(event) =>
          onPick(index, (event.nativeEvent as globalThis.PointerEvent).pointerType === "touch")
        }
      >
        <span className="cs-item-stand">
          {!load ? null : photo ? (
            <Hardware photo={photo} size="shelf" onError={() => setBroken(true)} />
          ) : (
            <Logo console={c} className="cs-item-logo" />
          )}
        </span>
        <span className="cs-item-name">
          {heart && <Heart aria-hidden="true" className="cs-item-heart" />}
          <span className="truncate">{title}</span>
        </span>
        <span className="cs-item-year">{year ?? "\u00a0"}</span>
      </button>
    </li>
  );
});

function StageHardware({ console: c, state }: { console: ConsoleLogo; state: "in" | "out" }) {
  const [broken, setBroken] = useState(false);
  const photo = broken ? undefined : CONSOLE_PHOTOS[c.name];
  return (
    <span className="cs-figure" data-state={state}>
      {photo ? (
        <Hardware photo={photo} size="stage" onError={() => setBroken(true)} />
      ) : (
        <span className="cs-neon">
          <Logo console={c} className="cs-neon-logo" />
        </span>
      )}
    </span>
  );
}

/** Catálogo do console em foco: quantos jogos e os clássicos dele. */
function useClassics(name: string): { count: number | null; games: Game[] } {
  const [state, setState] = useState<{ name: string; count: number; games: Game[] } | null>(null);
  useEffect(() => {
    let alive = true;
    // Passou rápido pela prateleira: não carrega o catálogo de cada um.
    const id = window.setTimeout(() => {
      consoleLibraries[name]
        ?.load()
        .then((games) => {
          if (alive)
            setState({ name, count: games.length, games: classicsOf(titleOf(name), games, 5) });
        })
        .catch(() => {});
    }, 180);
    return () => {
      alive = false;
      window.clearTimeout(id);
    };
  }, [name]);
  return state?.name === name ? state : { count: null, games: [] };
}

export function ConsoleShowroom({
  eras,
  index,
  heartConsole,
  paused,
  onIndexChange,
  onOpen,
  onOpenGame,
}: {
  eras: ConsoleEra[];
  index: number;
  heartConsole: string;
  /** Biblioteca aberta por cima: o teclado é dela. */
  paused: boolean;
  onIndexChange: (index: number) => void;
  onOpen: (name: string, opener: HTMLElement) => void;
  onOpenGame: (name: string, gameId: string, opener: HTMLElement) => void;
}) {
  const items = useMemo(
    () =>
      eras.flatMap((era) =>
        era.items.map((item, i) => ({ item, era: i === 0 ? era.label : undefined })),
      ),
    [eras],
  );
  const last = items.length - 1;
  const current = items[index]?.item ?? items[0]!.item;

  const rootRef = useRef<HTMLElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const [offset, setOffset] = useState(0);
  const [previous, setPrevious] = useState<{ index: number; dir: 1 | -1 } | null>(null);
  const [warm, setWarm] = useState(false);
  const [entering, setEntering] = useState(false);
  const peekRef = useRef<number | null>(null);
  const peekTimer = useRef(0);
  const enterTimer = useRef(0);
  const wheel = useRef({ sum: 0, at: 0 });
  const indexRef = useRef(index);
  // Mouse em cima não arrasta a prateleira; teclado, roda e épocas sim.
  const followRef = useRef(true);

  const center = useCallback((target: number) => {
    const view = windowRef.current;
    const track = trackRef.current;
    const item = track?.children[target];
    if (!view || !track || !(item instanceof HTMLElement)) return;
    const middle = item.offsetLeft + item.offsetWidth / 2 - view.clientWidth / 2;
    setOffset(Math.max(0, Math.min(middle, track.scrollWidth - view.clientWidth)));
  }, []);

  const go = useCallback(
    (target: number, follow: boolean) => {
      const next = Math.max(0, Math.min(last, target));
      if (next === indexRef.current) return;
      followRef.current = follow;
      onIndexChange(next);
    },
    [last, onIndexChange],
  );

  // Trocou o console: o de antes sai pro lado, o novo entra do outro.
  useEffect(() => {
    const from = indexRef.current;
    if (from !== index) setPrevious({ index: from, dir: index > from ? 1 : -1 });
    indexRef.current = index;
    if (followRef.current) center(index);
    followRef.current = true;
    const id = window.setTimeout(() => {
      preload(items[index + 1]?.item.name);
      preload(items[index - 1]?.item.name);
    }, 350);
    return () => window.clearTimeout(id);
  }, [index, center, items]);

  useEffect(() => {
    const view = windowRef.current;
    if (!view) return;
    const observer = new ResizeObserver(() => center(indexRef.current));
    observer.observe(view);
    return () => observer.disconnect();
  }, [center]);

  // As fotos longe do foco chegam depois, sem disputar com a principal.
  useEffect(() => {
    const id = window.setTimeout(() => setWarm(true), 1200);
    return () => {
      window.clearTimeout(id);
      window.clearTimeout(peekTimer.current);
      window.clearTimeout(enterTimer.current);
    };
  }, []);

  // Biblioteca abriu por cima (ex.: clique num clássico): nenhum timer
  // pendente pode trocar o console ou reabrir a biblioteca atrás dela.
  useEffect(() => {
    if (!paused) return;
    window.clearTimeout(peekTimer.current);
    window.clearTimeout(enterTimer.current);
    peekRef.current = null;
    setEntering(false);
  }, [paused]);

  const enter = useCallback(
    (target: number) => {
      const name = items[target]?.item.name;
      const opener =
        rootRef.current?.querySelector<HTMLElement>(`[data-shelf-index="${target}"]`) ?? null;
      if (!name || !opener) return;
      window.clearTimeout(peekTimer.current);
      if (!consoleLibraries[name]) {
        onOpen(name, opener);
        return;
      }
      setEntering(true);
      window.clearTimeout(enterTimer.current);
      enterTimer.current = window.setTimeout(() => {
        setEntering(false);
        onOpen(name, opener);
      }, ENTER_MS);
    },
    [items, onOpen],
  );

  const peek = useCallback(
    (target: number | null) => {
      if (target === peekRef.current) return;
      peekRef.current = target;
      window.clearTimeout(peekTimer.current);
      if (target === null) return;
      peekTimer.current = window.setTimeout(() => go(target, false), HOVER_MS);
    },
    [go],
  );

  const pick = useCallback(
    (target: number, touch: boolean) => {
      const same = target === indexRef.current;
      go(target, false);
      if (same || !touch) enter(target);
    },
    [go, enter],
  );

  // Setas funcionam assim que a tela abre, sem precisar clicar antes.
  useEffect(() => {
    if (paused) return;
    function onKey(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const active = document.activeElement;
      const free = !active || active === document.body || active.id === "conteudo";
      const root = rootRef.current;
      if (!root || !(free || root.contains(active))) return;
      const step = { ArrowRight: 1, ArrowLeft: -1, PageDown: 6, PageUp: -6 }[event.key];
      // Nas capas, as setas andam entre elas (controle), não na prateleira.
      if (step && active?.closest(".cs-classics")) return;
      const target =
        step !== undefined
          ? indexRef.current + step
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null;
      if (target !== null) {
        const next = Math.max(0, Math.min(last, target));
        // Na ponta da prateleira a seta sobra: o controle vai pro menu.
        if (next === indexRef.current) return;
        event.preventDefault();
        go(next, true);
        if (active instanceof HTMLElement && active.dataset["shelfIndex"]) {
          root
            .querySelector<HTMLElement>(`[data-shelf-index="${next}"]`)
            ?.focus({ preventScroll: true });
        }
      } else if (event.key === "Enter" && free) {
        event.preventDefault();
        enter(indexRef.current);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paused, last, go, enter]);

  function onWheel(event: ReactWheelEvent) {
    // Firefox manda a roda em linhas (deltaMode 1, deltaY 3): sem
    // converter, um clique da roda nunca chega no passo de 60.
    const unit = event.deltaMode === 1 ? 40 : event.deltaMode === 2 ? window.innerHeight : 1;
    const delta =
      (Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY) * unit;
    const now = performance.now();
    if (now - wheel.current.at < WHEEL_REST_MS) return;
    const sum = Math.sign(delta) === Math.sign(wheel.current.sum) ? wheel.current.sum + delta : delta;
    if (Math.abs(sum) < WHEEL_STEP) {
      wheel.current.sum = sum;
      return;
    }
    wheel.current = { sum: 0, at: now };
    go(indexRef.current + Math.sign(sum), true);
  }

  function onPointerMove(event: ReactPointerEvent<HTMLElement>) {
    if (event.pointerType === "touch") return;
    const box = event.currentTarget.getBoundingClientRect();
    const style = event.currentTarget.style;
    style.setProperty("--cs-mx", (((event.clientX - box.left) / box.width) * 2 - 1).toFixed(3));
    style.setProperty("--cs-my", (((event.clientY - box.top) / box.height) * 2 - 1).toFixed(3));
  }

  const { tint, year } = moodOf(current.name);
  const title = titleOf(current.name);
  const { count, games } = useClassics(current.name);
  const heart = isHeartConsole(current.name, heartConsole);
  const photo = CONSOLE_PHOTOS[current.name];
  const before = previous ? items[previous.index]?.item : undefined;
  const lights = [before, current].filter(
    (item, i, all): item is ConsoleLogo => Boolean(item) && all.indexOf(item) === i,
  );
  const facts = [
    year ? `Desde ${year}` : null,
    count === null ? null : `${count.toLocaleString("pt-BR")} ${count === 1 ? "jogo" : "jogos"}`,
  ].filter(Boolean);

  return (
    <section
      ref={rootRef}
      aria-label="Escolher console"
      data-native-scroll
      data-entering={entering ? "" : undefined}
      className="cs-room"
      style={{ "--cs-tint": tint, "--cs-dir": previous?.dir ?? 1 } as CSSProperties}
      onWheel={onWheel}
      onPointerMove={onPointerMove}
    >
      {/* Tira o fundo branco das poucas fotos que não vêm recortadas. */}
      <svg aria-hidden="true" width="0" height="0" className="absolute">
        <filter id="cs-no-white" x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
          <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -5 -5 -5 14.85 0" />
        </filter>
      </svg>

      <div aria-hidden="true" className="cs-lights">
        {lights.map((item) => (
          <span
            key={item.name}
            className="cs-light"
            style={{ "--cs-tint": moodOf(item.name).tint } as CSSProperties}
          />
        ))}
      </div>

      <div className="cs-stage">
        <div key={current.name} className="cs-info">
          <div className="cs-logo">
            {photo ? (
              // key: logo que falhou num console não vira texto nos outros.
              <Logo key={current.name} console={current} className="cs-logo-img" />
            ) : (
              <span className="cs-wordmark">{title}</span>
            )}
          </div>
          <h2 className="sr-only" aria-live="polite">
            {title}
          </h2>
          <p className="cs-facts">
            {heart && (
              <span className="cs-heart">
                <Heart aria-hidden="true" className="size-4 fill-current" />
                Seu console do coração
              </span>
            )}
            <span>{facts.join(" · ") || "\u00a0"}</span>
          </p>
          <ul
            className="cs-classics"
            data-square={SQUARE_COVERS.has(current.name) ? "" : undefined}
            aria-label={`Clássicos de ${title}`}
          >
            {games.map((game, i) => (
              <li key={game.id} style={{ "--cs-i": i } as CSSProperties}>
                <button
                  type="button"
                  aria-label={splitTitle(game.title).name}
                  title={splitTitle(game.title).name}
                  onClick={(event) => onOpenGame(current.name, game.id, event.currentTarget)}
                >
                  <CoverCase title={game.title} console={current.name} />
                  <Image cover priority fill src={game.cover} alt="" onError={hideBroken} />
                </button>
              </li>
            ))}
          </ul>
          <button type="button" data-pad-first className="cs-enter" onClick={() => enter(index)}>
            Entrar
          </button>
        </div>

        <div className="cs-hero" onClick={() => enter(index)}>
          {year && (
            <span key={year} aria-hidden="true" className="cs-year">
              {year}
            </span>
          )}
          <span aria-hidden="true" className="cs-floor" />
          {before && before !== current && (
            <StageHardware key={before.name} console={before} state="out" />
          )}
          <StageHardware key={current.name} console={current} state="in" />
        </div>
      </div>

      <div className="cs-shelf">
        <button
          type="button"
          tabIndex={-1}
          aria-label="Console anterior"
          disabled={index === 0}
          onClick={() => go(index - 1, true)}
          className="cs-arrow left-3"
        >
          <ChevronLeft aria-hidden="true" className="size-5" />
        </button>
        <div ref={windowRef} className="cs-window">
          <ul
            ref={trackRef}
            className="cs-track"
            style={{ transform: `translate3d(${-offset}px, 0, 0)` }}
          >
            {items.map(({ item, era }, i) => (
              <ShelfItem
                key={item.name}
                console={item}
                index={i}
                era={era}
                focused={i === index}
                heart={isHeartConsole(item.name, heartConsole)}
                load={warm || Math.abs(i - index) <= 12}
                onPeek={peek}
                onPick={pick}
              />
            ))}
          </ul>
        </div>
        <button
          type="button"
          tabIndex={-1}
          aria-label="Próximo console"
          disabled={index === last}
          onClick={() => go(index + 1, true)}
          className="cs-arrow right-3"
        >
          <ChevronRight aria-hidden="true" className="size-5" />
        </button>
      </div>

    </section>
  );
}
