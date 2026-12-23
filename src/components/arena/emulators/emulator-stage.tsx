import { useEffect, useState, type CSSProperties } from "react";
import { CONSOLE_MOOD } from "@/components/arena/big-picture/bp-cinema";
import {
  CONSOLE_EXTRA,
  CONSOLE_PHOTOS,
  photoRatio,
  photoUrl,
  type ConsolePhoto,
} from "@/components/arena/consoles/console-hardware";
import { classicsOf } from "@/components/arena/consoles/classics";
import { consoleLogos } from "@/lib/console-logos";
import { consoleLibraries, type Game } from "@/lib/data";
import type { ConsoleLogo, Emulator } from "@/lib/emulators";
import { cn } from "@/lib/utils";

/**
 * O que liga um emulador aos consoles dele: foto do aparelho, cor da luz,
 * logo e catálogo, os mesmos da aba Consoles.
 */

/** Id do console em lib/emulators -> nome dele na aba Consoles. */
const CONSOLE_KEYS: Record<string, string> = {
  wiiu: "Wii U",
  "3ds": "3DS",
  gamecube: "GAMECUBE",
  wii: "Wii",
  playstation: "PlayStation",
  ps2: "PS2",
  psp: "PSP",
  ps3: "PS3",
  switch: "SWITCH",
  switch2: "SWITCH 2",
  xbox: "XBOX",
  xbox360: "XBOX 360",
  snes: "SUPER NINTENDO",
  nes: "NES",
  n64: "NINTENDO 64",
  dreamcast: "Dreamcast",
  saturn: "SEGA SATURN",
  nds: "NINTENDO DS",
  gba: "GAME BOY ADVANCE",
  gameboy: "GAME BOY",
  gbc: "GAME BOY COLOR",
  megadrive: "MEGA DRIVE",
  mastersystem: "Master System",
  gamegear: "GAME GEAR",
  naomi: "NAOMI 2",
  atomiswave: "ATOMISWAVE",
  pcengine: "PC Engine",
  megacd: "MEGA-CD",
  sega32x: "32X",
  sg1000: "SG-1000",
  arcade: "MAME",
  atari2600: "ATARI 2600",
  amiga: "AMIGA",
  ngp: "NEOGEO POCKET",
  pokemonmini: "Pokémon mini",
};

/** Os do RetroArch já apontam pro logo: o caminho dele diz qual é. */
const KEY_BY_LOGO = new Map(Object.entries(consoleLogos).map(([key, { src }]) => [src, key]));

/** Fliperama não tem "o aparelho": a máquina de rua conta por todos. */
const ARCADE = new Set([
  "MAME",
  "FINALBURN NEO",
  "CPS I",
  "CPS II",
  "CPS III",
  "NAOMI 2",
  "ATOMISWAVE",
  "LIGHT GUN",
]);

export type StageConsole = {
  key: string;
  title: string;
  tint: string;
  photo: ConsolePhoto | undefined;
  logo: string | undefined;
};

export function stageConsole(item: ConsoleLogo): StageConsole {
  const key = CONSOLE_KEYS[item.id] ?? KEY_BY_LOGO.get(item.src ?? "") ?? item.name;
  return {
    key,
    title: item.id === "arcade" ? "Fliperama" : (consoleLibraries[key]?.title ?? item.name),
    tint: CONSOLE_MOOD[key]?.tint ?? CONSOLE_EXTRA[key]?.tint ?? "#6d3bd1",
    photo: CONSOLE_PHOTOS[ARCADE.has(key) ? "NEO GEO" : key],
    logo: consoleLogos[key]?.src ?? item.src,
  };
}

/** Abre dezenas de consoles: mostra um trio de clássicos em vez de um só. */
export function isCollection(emulator: Emulator): boolean {
  return emulator.consoles.length > 12;
}
const TRIO = ["SUPER NINTENDO", "NINTENDO 64", "MEGA DRIVE"];

/** "GameCube e Wii", "Mega Drive e mais 5", "69 consoles". */
export function consolesLabel(emulator: Emulator): string {
  if (isCollection(emulator)) {
    return `${emulator.totalConsoles ?? emulator.consoles.length} consoles`;
  }
  const [first, second, ...rest] = emulator.consoles.map((item) => stageConsole(item).title);
  if (!second) return first ?? "";
  return rest.length === 0 ? `${first} e ${second}` : `${first} e mais ${rest.length + 1}`;
}

/** Foto recortada na borda do aparelho, pra ele encostar mesmo no chão. */
function Hardware({
  photo,
  sharp,
  onError,
}: {
  photo: ConsolePhoto;
  sharp: boolean;
  onError: () => void;
}) {
  const [left, top, right, bottom] = photo.trim;
  const zoomX = 100 / (100 - left - right);
  const zoomY = 100 / (100 - top - bottom);
  const thumb = photoUrl(photo, 250);
  // Em pé (PS2, fliperama) a foto aparece estreita: baixa menor.
  const small = photoRatio(photo) < 1.1 ? 500 : 960;
  return (
    <span
      className="em-hardware"
      style={{ "--em-ratio": photoRatio(photo).toFixed(3) } as CSSProperties}
      title={sharp && photo.credit ? `Foto: ${photo.credit}` : undefined}
    >
      <img
        src={sharp ? photoUrl(photo, small) : thumb}
        alt=""
        draggable={false}
        decoding="async"
        loading={sharp ? "eager" : "lazy"}
        onError={onError}
        style={{
          left: `${-left * zoomX}%`,
          top: `${-top * zoomY}%`,
          width: `${100 * zoomX}%`,
          height: `${100 * zoomY}%`,
          // A miniatura da lista já está na memória: segura o lugar.
          backgroundImage: sharp && !photo.white ? `url("${thumb}")` : undefined,
          filter: photo.white ? "url(#em-no-white)" : undefined,
        }}
      />
    </span>
  );
}

/** Logo do console; sem logo (ou se ele não abrir), o nome escrito. */
export function ConsoleMark({ item, className }: { item: StageConsole; className?: string }) {
  const [broken, setBroken] = useState(false);
  if (!item.logo || broken) return <span className="em-wordmark">{item.title}</span>;
  return (
    <img
      src={item.logo}
      alt={item.title}
      draggable={false}
      onError={() => setBroken(true)}
      className={className}
    />
  );
}

/** O aparelho, ou o logo dele aceso quando não existe foto. */
function Figure({ item, sharp }: { item: StageConsole; sharp: boolean }) {
  const [broken, setBroken] = useState(false);
  return item.photo && !broken ? (
    <Hardware photo={item.photo} sharp={sharp} onError={() => setBroken(true)} />
  ) : (
    <ConsoleMark item={item} className="em-neon" />
  );
}

export function ConsoleFigures({
  emulator,
  picked,
  sharp = false,
  className,
}: {
  emulator: Emulator;
  /** Console escolhido dentro do emulador; sem escolha, o principal. */
  picked?: StageConsole | null;
  /** No palco a foto vem grande; na lista, a miniatura. */
  sharp?: boolean;
  className?: string;
}) {
  const consoles = emulator.consoles.map(stageConsole);
  const shown = picked
    ? [picked]
    : isCollection(emulator)
      ? TRIO.flatMap((key) => consoles.find((item) => item.key === key) ?? [])
      : consoles.slice(0, 1);
  return (
    <span className={cn("em-figures", className)} data-count={shown.length} aria-hidden="true">
      {shown.map((item) => (
        <Figure key={item.key} item={item} sharp={sharp} />
      ))}
    </span>
  );
}

/** Os clássicos do console no palco, tirados do catálogo dele. */
export function useClassics(item: StageConsole, limit: number): Game[] | null {
  const { key, title } = item;
  const [state, setState] = useState<{ key: string; games: Game[] } | null>(null);
  useEffect(() => {
    let alive = true;
    const done = (games: Game[]) => alive && setState({ key, games });
    const library = consoleLibraries[key];
    if (!library) done([]);
    else {
      library.load().then(
        (games) => done(classicsOf(title, games, limit)),
        () => done([]),
      );
    }
    return () => {
      alive = false;
    };
  }, [key, title, limit]);
  return state?.key === key ? state.games : null;
}
