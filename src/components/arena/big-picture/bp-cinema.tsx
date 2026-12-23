import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Download, LayoutGrid, Pause, Star } from "lucide-react";
import Image from "@/components/arena/image";
import type { PadKind } from "@/components/arena/controller/use-gamepads";
import { consoleLogos } from "@/lib/console-logos";
import { consoleLibraries, consoles } from "@/lib/data";
import { isNostalgicConsole, saveMediaKind } from "@/lib/home";
import type { InstalledGame } from "@/lib/installed-games";
import { cn } from "@/lib/utils";
import "./bp-cinema.css";

/* ------------------------------------------------------------------ */
/* Consoles                                                            */
/* ------------------------------------------------------------------ */

/**
 * Luz e ano (1º lançamento) dos consoles da fileira do Início, na ordem
 * em que aparecem: dos mais novos pros mais antigos.
 */
export const CONSOLE_MOOD: Record<string, { tint: string; year: number }> = {
  PS5: { tint: "#2f6bff", year: 2020 },
  "XBOX SERIES": { tint: "#1f8f3a", year: 2020 },
  "SWITCH 2": { tint: "#d4202f", year: 2025 },
  SWITCH: { tint: "#c81e2b", year: 2017 },
  PS4: { tint: "#1d4fb8", year: 2013 },
  "XBOX ONE": { tint: "#2c7d2f", year: 2013 },
  PS3: { tint: "#39466e", year: 2006 },
  "XBOX 360": { tint: "#5f9e2f", year: 2005 },
  PS2: { tint: "#2a5bd7", year: 2000 },
  PlayStation: { tint: "#5f6f9c", year: 1994 },
  PSP: { tint: "#3d6fb5", year: 2004 },
  "Wii U": { tint: "#1f86b0", year: 2012 },
  Wii: { tint: "#2ba3cf", year: 2006 },
  GAMECUBE: { tint: "#5a45c8", year: 2001 },
  "NINTENDO 64": { tint: "#1f9a4d", year: 1996 },
  "SUPER NINTENDO": { tint: "#7a4fd0", year: 1990 },
  NES: { tint: "#b3262e", year: 1983 },
  "3DS": { tint: "#c0243a", year: 2011 },
  "NINTENDO DS": { tint: "#4d6a86", year: 2004 },
  "GAME BOY ADVANCE": { tint: "#4338ca", year: 2001 },
  "GAME BOY": { tint: "#6f8a1f", year: 1989 },
  "MEGA DRIVE": { tint: "#c2242c", year: 1988 },
  Dreamcast: { tint: "#e2571c", year: 1998 },
  "SEGA SATURN": { tint: "#3a55b8", year: 1994 },
};

/** Última peça da fileira: leva pra aba com todos os consoles. */
export const BP_ALL_CONSOLES = "__todos";

const DEFAULT_TINT = "#6d3bd1";

/** Consoles do Início: o do coração primeiro, depois do PS5 pra trás. */
export function homeConsoleNames(heart?: string): string[] {
  const available = new Set(consoles.map((c) => c.name).filter((name) => consoleLibraries[name]));
  const ordered = [heart ?? "", ...Object.keys(CONSOLE_MOOD)];
  return [...[...new Set(ordered)].filter((name) => available.has(name)), BP_ALL_CONSOLES];
}

export function consoleTint(name: string | undefined): string {
  return (name ? CONSOLE_MOOD[name]?.tint : undefined) ?? DEFAULT_TINT;
}

/** Aceita a chave ("PS2") ou o nome por extenso ("PlayStation 2"). */
export function consoleLogoFor(title: string): string | undefined {
  const key = Object.keys(consoleLogos).find(
    (name) => name === title || consoleLibraries[name]?.title === title,
  );
  return key ? consoleLogos[key]?.src : undefined;
}

/* ------------------------------------------------------------------ */
/* Cenário: a tela inteira vira o jogo focado                           */
/* ------------------------------------------------------------------ */

export type BpScenery = {
  /** Troca de cenário = troca de chave. */
  key: string;
  /** Arte larga: enche a tela. */
  wide?: string | undefined;
  /** Só capa: vira luz desfocada. */
  cover?: string | undefined;
  /** Logo grande do console, quando não há jogo em foco. */
  logo?: string | undefined;
  tint?: string | undefined;
};

/**
 * Cruza um cenário no outro. O antigo só sai depois que a imagem nova
 * carregou, então nunca pisca preto. Imagem quebrada fica escondida e
 * sobra a luz da cor do console.
 */
export function BpScene({
  scenery,
  dim = false,
  idle = false,
}: {
  scenery: BpScenery;
  /** Telas de grade: fundo mais escuro, pra não brigar com as capas. */
  dim?: boolean;
  /** Modo vitrine: arte limpa, sem o escurecido de baixo. */
  idle?: boolean;
}) {
  const [layers, setLayers] = useState<BpScenery[]>([scenery]);
  const [ready, setReady] = useState<string | null>(null);
  const latest = useRef(scenery);
  latest.current = scenery;

  useEffect(() => {
    setLayers((current) => {
      const last = current[current.length - 1];
      return last?.key === scenery.key ? current : [...current.slice(-1), latest.current];
    });
    if (!latest.current.wide && !latest.current.cover) setReady(scenery.key);
    // Imagem que nem carrega nem dá erro não pode segurar o cenário velho.
    const timer = window.setTimeout(() => setReady(scenery.key), 2500);
    return () => window.clearTimeout(timer);
  }, [scenery.key]);

  useEffect(() => {
    if (ready !== scenery.key) return;
    const timer = window.setTimeout(() => setLayers((current) => current.slice(-1)), 900);
    return () => window.clearTimeout(timer);
  }, [ready, scenery.key]);

  return (
    <div
      className={cn("bpc-scene", dim && "bpc-scene-dim", idle && "bpc-scene-idle")}
      aria-hidden="true"
    >
      {layers.map((layer, index) => {
        const isTop = index === layers.length - 1;
        return (
          <SceneLayer
            key={layer.key}
            layer={layer}
            visible={isTop ? ready === layer.key : true}
            leaving={!isTop && ready === scenery.key}
            // Só a camada de cima avisa: a antiga renderiza de novo e
            // avisaria que "ela" está pronta, travando a troca.
            onReady={() => {
              if (layer.key === latest.current.key) setReady(layer.key);
            }}
          />
        );
      })}
      <div className="bpc-scene-shade" />
      <div className="bpc-scene-grain" />
    </div>
  );
}

function SceneLayer({
  layer,
  visible,
  leaving,
  onReady,
}: {
  layer: BpScenery;
  visible: boolean;
  /** A nova já chegou: o logo daqui sai antes, pra não ver dois juntos. */
  leaving: boolean;
  onReady: () => void;
}) {
  const [broken, setBroken] = useState(false);
  const image = layer.wide ?? layer.cover;
  return (
    <div
      className={cn("bpc-layer", visible && "bpc-layer-on", leaving && "bpc-layer-leaving")}
      style={{ "--bpc-tint": layer.tint ?? DEFAULT_TINT } as CSSProperties}
    >
      <div className="bpc-layer-tint" />
      {image && !broken && (
        <Image
          src={image}
          alt=""
          priority
          onLoad={onReady}
          onError={() => {
            setBroken(true);
            onReady();
          }}
          ref={(el) => {
            if (el?.complete && el.naturalWidth > 0) onReady();
          }}
          className={layer.wide ? "bpc-layer-wide" : "bpc-layer-blur"}
        />
      )}
      {image && !layer.wide && !broken && (
        <Image src={image} alt="" priority className="bpc-layer-cover-art" />
      )}
      {layer.logo && <Image src={layer.logo} alt="" priority className="bpc-layer-logo" />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Mídia: disco ou cartucho que sai de trás da capa                      */
/* ------------------------------------------------------------------ */

export function BpMedia({
  kind,
  cover,
  size,
}: {
  kind: "disco" | "cartucho";
  cover: string;
  size: number;
}) {
  if (kind === "disco") {
    return (
      <span className="bpc-disc" style={{ width: size, height: size }}>
        <Image src={cover} alt="" priority className="bpc-disc-art" />
        <span className="bpc-disc-shine" />
        <span className="bpc-disc-hole" />
      </span>
    );
  }
  return (
    <span className="bpc-cart" style={{ width: size * 0.78, height: size * 0.94 }}>
      <Image src={cover} alt="" priority className="bpc-cart-art" />
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Início                                                               */
/* ------------------------------------------------------------------ */

export type BpHomeItem =
  | { kind: "game"; key: string; game: InstalledGame; meta: string }
  | {
      kind: "download";
      key: string;
      title: string;
      console: string;
      cover: string;
      pct: number;
      paused: boolean;
    }
  | { kind: "library"; key: string; count: number };

type HomeSizes = {
  cover: number;
  focusCover: number;
  tile: number;
  peek: number;
  width: number;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function measureHome(width: number, height: number): HomeSizes {
  const cover = Math.round(clamp(height * 0.205, 128, 300));
  return {
    cover,
    focusCover: Math.round(cover * 1.34),
    tile: Math.round(clamp(height * 0.125, 84, 170)),
    peek: Math.round(clamp(height * 0.082, 56, 110)),
    width,
  };
}

/** Tamanhos em função da tela: igual na TV 4K e no notebook 1366x768. */
function useHomeSizes(): HomeSizes {
  const [sizes, setSizes] = useState(() => measureHome(1920, 1080));
  useEffect(() => {
    const update = () => setSizes(measureHome(window.innerWidth, window.innerHeight));
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return sizes;
}

const ROW_GAP = 18;
const ROW_PAD = 56;

/**
 * Deslize da fileira: só anda quando precisa, e deixa uma capa anterior
 * à vista. Com poucos jogos ela fica parada (nada some pela esquerda).
 */
export function homeShelfOffset(
  index: number,
  count: number,
  item: number,
  focused: number,
  viewport: number,
): number {
  const total = (count - 1) * (item + ROW_GAP) + focused + ROW_PAD * 2;
  const max = Math.max(0, total - viewport);
  return -clamp((index - 1) * (item + ROW_GAP), 0, max);
}

export function BpHome({
  items,
  consoleNames,
  focusIndex,
  active,
  onSelectItem,
  onSelectConsole,
}: {
  items: BpHomeItem[];
  consoleNames: string[];
  /** Contagem corrida: primeiro a estante, depois os consoles. */
  focusIndex: number;
  /** Falso com menu/busca abertos: tira o destaque sem mexer no foco. */
  active: boolean;
  onSelectItem: (item: BpHomeItem, index: number) => void;
  onSelectConsole: (name: string, index: number) => void;
}) {
  const sizes = useHomeSizes();
  const onConsoles = focusIndex >= items.length;
  // A fileira que está fora de cena guarda onde o foco estava.
  const lastShelf = useRef(0);
  const lastConsole = useRef(0);
  if (onConsoles)
    lastConsole.current = Math.min(focusIndex - items.length, consoleNames.length - 1);
  else lastShelf.current = focusIndex;
  const shelfIndex = Math.min(lastShelf.current, items.length - 1);
  const consoleIndex = Math.max(0, lastConsole.current);

  const coverW = Math.round(sizes.cover * 0.75);
  const focusW = Math.round(sizes.focusCover * 0.75);
  // Proporção de uma caixinha de verdade: o disco cabe inteiro atrás dela.
  const media = Math.round(focusW * 0.96);
  const mediaPeek = Math.round(media * 0.5);
  const tileW = Math.round(sizes.tile * 1.72);
  const consolesH = sizes.tile + 62;
  const shelfBottom = sizes.peek + 34;
  const heroBottom = onConsoles ? consolesH + 40 : shelfBottom + sizes.focusCover + 34;

  const focusedItem = items[shelfIndex];
  const consoleName = consoleNames[consoleIndex];
  const focusedHasMedia = focusedItem?.kind === "game";

  return (
    <div className={cn("bpc-home", onConsoles && "bpc-home-consoles")}>
      <div className="bpc-hero" style={{ bottom: heroBottom, paddingInline: ROW_PAD }}>
        {onConsoles && consoleName ? (
          <HeroText key={`console-${consoleName}`} {...consoleHero(consoleName)} />
        ) : (
          focusedItem && <HeroFor key={focusedItem.key} item={focusedItem} />
        )}
      </div>

      <div className="bpc-shelf" style={{ bottom: shelfBottom, height: sizes.focusCover }}>
        <div
          className="bpc-shelf-track"
          style={{
            gap: ROW_GAP,
            paddingInline: ROW_PAD,
            transform: `translate3d(${homeShelfOffset(
              shelfIndex,
              items.length,
              coverW,
              focusW + mediaPeek,
              sizes.width,
            )}px,0,0)`,
          }}
        >
          {items.map((item, index) => {
            const focused = index === shelfIndex && !onConsoles;
            const open = focused && active;
            const height = focused ? sizes.focusCover : sizes.cover;
            const width = focused ? focusW : coverW;
            const label =
              item.kind === "game"
                ? item.game.title
                : item.kind === "download"
                  ? `${item.title}, baixando ${item.pct}%`
                  : "Todos os jogos";
            return (
              <button
                key={item.key}
                type="button"
                data-bp
                data-fav-id={item.kind === "game" ? item.game.id : undefined}
                aria-label={label}
                onClick={() => onSelectItem(item, index)}
                className={cn("bpc-item", focused && "bpc-item-focus")}
                style={{ width: width + (focused && item.kind === "game" ? mediaPeek : 0), height }}
              >
                {item.kind === "game" && (
                  <span
                    className="bpc-media"
                    style={{
                      left: width - media,
                      transform: `translate3d(${open ? mediaPeek : 0}px,0,0)`,
                      opacity: focused ? 1 : 0,
                    }}
                  >
                    {/* Só o jogo em foco monta o disco: fileira grande fica leve. */}
                    {focused && (
                      <BpMedia
                        kind={saveMediaKind(item.game.console)}
                        cover={item.game.cover}
                        size={media}
                      />
                    )}
                  </span>
                )}
                <span className="bpc-case" style={{ width, height }}>
                  <CaseFace item={item} />
                  <span className="bpc-case-sheen" />
                  {item.kind === "game" && item.game.favorite && (
                    <Star className="bpc-case-star" aria-hidden="true" />
                  )}
                </span>
              </button>
            );
          })}
        </div>
        <div className={cn("bpc-shelf-glass", focusedHasMedia && active && "bpc-shelf-glass-on")} />
      </div>

      <div className="bpc-consoles" style={{ bottom: onConsoles ? 20 : sizes.peek - consolesH }}>
        <h2 style={{ paddingInline: ROW_PAD }}>Escolha um console</h2>
        <div
          className="bpc-shelf-track bpc-consoles-track"
          style={{
            gap: ROW_GAP,
            paddingInline: ROW_PAD,
            transform: `translate3d(${homeShelfOffset(
              consoleIndex,
              consoleNames.length,
              tileW,
              tileW,
              sizes.width,
            )}px,0,0)`,
          }}
        >
          {consoleNames.map((name, index) => {
            const focused = onConsoles && index === consoleIndex;
            const logo = consoleLogos[name]?.src;
            const isAll = name === BP_ALL_CONSOLES;
            const title = isAll ? "Ver todos" : (consoleLibraries[name]?.title ?? name);
            // Só carrega os logos perto do foco; o resto espera a vez.
            const near = Math.abs(index - consoleIndex) <= 9;
            return (
              <button
                key={name}
                type="button"
                data-bp
                aria-label={title}
                onClick={() => onSelectConsole(name, items.length + index)}
                className={cn("bpc-tile", focused && active && "bpc-tile-focus")}
                style={
                  {
                    width: tileW,
                    height: sizes.tile,
                    "--bpc-tint": consoleTint(name),
                  } as CSSProperties
                }
              >
                {isAll ? (
                  <span className="bpc-tile-all">
                    <LayoutGrid aria-hidden="true" />
                    {title}
                  </span>
                ) : logo ? (
                  <Image src={logo} alt="" priority={near} />
                ) : (
                  <span>{title}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function consoleHero(name: string): { kicker: string; title: string; meta: string } {
  if (name === BP_ALL_CONSOLES) {
    const total = consoles.filter((c) => consoleLibraries[c.name]).length;
    return {
      kicker: "Tem mais",
      title: "Todos os consoles",
      meta: `${total} consoles pra explorar`,
    };
  }
  const year = CONSOLE_MOOD[name]?.year;
  return {
    kicker: isNostalgicConsole(name) ? "Volte no tempo" : "Escolha um console",
    title: consoleLibraries[name]?.title ?? name,
    meta: year ? `Desde ${year}` : "",
  };
}

function CaseFace({ item }: { item: BpHomeItem }) {
  const [broken, setBroken] = useState(false);
  if (item.kind === "library") {
    return (
      <span className="bpc-face-library">
        <LayoutGrid aria-hidden="true" />
        <span>Todos os jogos</span>
      </span>
    );
  }
  const cover = item.kind === "game" ? item.game.cover : item.cover;
  const title = item.kind === "game" ? item.game.title : item.title;
  if (broken) return <span className="bpc-face-name">{title}</span>;
  return (
    <>
      <Image
        src={cover}
        alt=""
        priority
        onError={() => setBroken(true)}
        className={item.kind === "download" ? "bpc-face-off" : undefined}
      />
      {item.kind === "download" && (
        <>
          {/* A cor sobe junto com o download. */}
          <Image
            src={cover}
            alt=""
            priority
            style={{ clipPath: `inset(${100 - item.pct}% 0 0 0)` }}
          />
          <span className="bpc-face-pct">
            {item.paused ? <Pause aria-hidden="true" /> : <Download aria-hidden="true" />}
            {item.pct}%
          </span>
        </>
      )}
    </>
  );
}

function HeroFor({ item }: { item: BpHomeItem }) {
  if (item.kind === "library") {
    return (
      <HeroText
        kicker="Sua coleção"
        title="Todos os jogos"
        meta={`${item.count} ${item.count === 1 ? "jogo instalado" : "jogos instalados"} neste PC`}
      />
    );
  }
  if (item.kind === "download") {
    return (
      <HeroText
        kicker={item.paused ? "Download pausado" : "Baixando agora"}
        title={item.title}
        meta={`${item.console} · ${item.pct}%`}
      />
    );
  }
  return (
    <HeroText
      logo={consoleLogoFor(item.game.console)}
      kicker={item.game.console}
      title={item.game.title}
      meta={item.meta}
    />
  );
}

function HeroText({
  logo,
  kicker,
  title,
  meta,
}: {
  logo?: string | undefined;
  kicker: string;
  title: string;
  meta: string;
}) {
  return (
    <div className="bpc-hero-in">
      {logo ? (
        <Image src={logo} alt={kicker} priority className="bpc-hero-logo" />
      ) : (
        <p className="bpc-hero-kicker">{kicker}</p>
      )}
      <h1 className={cn("bpc-hero-title", title.length > 24 && "bpc-hero-title-long")}>{title}</h1>
      <p className="bpc-hero-meta">{meta}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Vitrine: parado por um tempo, a tela vira quadro                      */
/* ------------------------------------------------------------------ */

export function BpIdle({ title, clock }: { title: string; clock: string }) {
  return (
    <div className="bpc-idle" aria-hidden="true">
      <p className="bpc-idle-clock">{clock}</p>
      <p key={title} className="bpc-idle-title">
        {title}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Abrindo o jogo                                                       */
/* ------------------------------------------------------------------ */

/** Duração da abertura, em ms. O app de Windows abre o jogo no fim dela. */
export const BP_LAUNCH_MS = 3000;

export function BpLaunch({ game }: { game: InstalledGame }) {
  const logo = consoleLogoFor(game.console);
  return (
    <div className="bpc-launch" role="status" aria-label={`Abrindo ${game.title}`}>
      <Image src={game.cover} alt="" priority className="bpc-launch-bg" />
      <div className="bpc-launch-stage">
        <div className="bpc-launch-box">
          <span className="bpc-launch-media">
            <BpMedia kind={saveMediaKind(game.console)} cover={game.cover} size={256} />
          </span>
          <Image src={game.cover} alt="" priority className="bpc-launch-cover" />
        </div>
        {logo && <Image src={logo} alt={game.console} priority className="bpc-launch-logo" />}
        <p className="bpc-launch-title">{game.title}</p>
        <span className="bpc-launch-bar" style={{ animationDuration: `${BP_LAUNCH_MS - 300}ms` }} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Botões do rodapé: mudam com o controle na mão                         */
/* ------------------------------------------------------------------ */

export type BpInput = PadKind | "keyboard";
export type BpGlyph = "select" | "back" | "favorite" | "search" | "menu" | "prev" | "next";

const GLYPHS: Record<BpInput, Record<BpGlyph, string>> = {
  xbox: { select: "A", back: "B", favorite: "X", search: "Y", menu: "≡", prev: "LB", next: "RB" },
  generic: {
    select: "A",
    back: "B",
    favorite: "X",
    search: "Y",
    menu: "≡",
    prev: "LB",
    next: "RB",
  },
  playstation: {
    select: "✕",
    back: "○",
    favorite: "□",
    search: "△",
    menu: "≡",
    prev: "L1",
    next: "R1",
  },
  // No Nintendo a posição manda: o botão de baixo é o B.
  nintendo: { select: "B", back: "A", favorite: "Y", search: "X", menu: "+", prev: "L", next: "R" },
  keyboard: {
    select: "Enter",
    back: "Esc",
    favorite: "X",
    search: "Y",
    menu: "M",
    prev: "Q",
    next: "E",
  },
};

export function BpKey({ input, glyph }: { input: BpInput; glyph: BpGlyph }) {
  const shoulder = glyph === "prev" || glyph === "next";
  return (
    <span
      className={cn(
        "bpc-key",
        (input === "keyboard" || shoulder) && "bpc-key-square",
        shoulder && "bpc-key-soft",
      )}
    >
      {GLYPHS[input][glyph]}
    </span>
  );
}

export function BpPrompt({
  input,
  glyph,
  label,
}: {
  input: BpInput;
  glyph: BpGlyph;
  label: string;
}) {
  return (
    <span className="bpc-prompt">
      <BpKey input={input} glyph={glyph} />
      {label}
    </span>
  );
}
