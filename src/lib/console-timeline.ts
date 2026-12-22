import type { ConsoleLogo } from "@/lib/data";

/**
 * Linha do tempo dos consoles (nostalgia, item 3): cada console entra na
 * década do ano de lançamento. Coletâneas de arcade sem um ano único
 * (MAME, FinalBurn Neo, Light Gun) ficam em "Outros" de propósito —
 * chutar uma década pra elas seria inventar história.
 */
export const CONSOLE_LAUNCH_YEAR: Record<string, number> = {
  "SWITCH 2": 2025,
  SWITCH: 2017,
  PS5: 2020,
  "XBOX SERIES": 2020,
  PS4: 2013,
  "XBOX ONE": 2013,
  PS3: 2006,
  "XBOX 360": 2005,
  PS2: 2000,
  PlayStation: 1994,
  PSP: 2004,
  "Wii U": 2012,
  "SUPER NINTENDO": 1990,
  NES: 1983,
  GAMECUBE: 2001,
  "NINTENDO 64": 1996,
  Dreamcast: 1998,
  "SEGA SATURN": 1994,
  "3DS": 2011,
  "NINTENDO DS": 2004,
  "GAME BOY ADVANCE": 2001,
  "GAME BOY": 1989,
  "GAME BOY COLOR": 1998,
  "MEGA DRIVE": 1988,
  "Master System": 1985,
  "GAME GEAR": 1990,
  "MEGA-CD": 1991,
  "32X": 1994,
  "SG-1000": 1983,
  "CPS I": 1988,
  "CPS II": 1993,
  "CPS III": 1996,
  "NEO GEO": 1990,
  "NEO·GEO CD": 1994,
  "NEOGEO POCKET": 1998,
  "POCKET COLOR": 1999,
  ATOMISWAVE: 2003,
  "ATARI 2600": 1977,
  "ATARI 5200": 1982,
  "ATARI 7800": 1986,
  JAGUAR: 1993,
  "DISK SYSTEM": 1986,
  "VIRTUAL BOY": 1995,
  "GAME & WATCH": 1980,
  "PC Engine": 1987,
  "PC Engine CD": 1988,
  SUPERGRAFX: 1989,
  "NAOMI 2": 2000,
  "WonderSwan Color": 2000,
  "3DO": 1993,
  COLECOVISION: 1982,
  "ODYSSEY²": 1978,
  VECTREX: 1982,
  "SUFAMI TURBO": 1996,
  "PHILIPS CD-i": 1991,
  AMIGA: 1985,
  XBOX: 2001,
  Wii: 2006,
  LYNX: 1989,
  WonderSwan: 1999,
  INTELLIVISION: 1979,
  "Pokémon mini": 2001,
  "SEGA PICO": 1993,
  "64DD": 1999,
  Satellaview: 1995,
  "JAGUAR CD": 1995,
  CDTV: 1991,
  "CHANNEL F": 1976,
  astrocade: 1977,
  "ARCADIA-2001": 1982,
  "Super Cassette Vision": 1984,
  "CASIO LOOPY": 1995,
  "CASIO PV-1000": 1983,
  "SUPER A'CAN": 1995,
  CREATIVISION: 1981,
  "V.SMILE": 2004,
  GP32: 2001,
  "game.com": 1997,
  SUPERVISION: 1992,
  "GAME MASTER": 1990,
  "ADVENTURE VISION": 1982,
};

export type ConsoleDecadeId = "anos-70" | "anos-80" | "anos-90" | "anos-2000" | "anos-2010" | "hoje" | "outros";

export type ConsoleDecade = {
  id: ConsoleDecadeId;
  label: string;
  /** Rótulo curto do atalho no topo. */
  shortcut: string;
  items: ConsoleLogo[];
};

const DECADE_ORDER: { id: ConsoleDecadeId; label: string; shortcut: string }[] = [
  { id: "anos-70", label: "Anos 70", shortcut: "70" },
  { id: "anos-80", label: "Anos 80", shortcut: "80" },
  { id: "anos-90", label: "Anos 90", shortcut: "90" },
  { id: "anos-2000", label: "Anos 2000", shortcut: "2000" },
  { id: "anos-2010", label: "Anos 2010", shortcut: "2010" },
  { id: "hoje", label: "Hoje", shortcut: "Hoje" },
  { id: "outros", label: "Outros", shortcut: "Outros" },
];

export function consoleDecadeId(name: string): ConsoleDecadeId {
  const year = CONSOLE_LAUNCH_YEAR[name];
  if (year === undefined) return "outros";
  if (year < 1980) return "anos-70";
  if (year < 1990) return "anos-80";
  if (year < 2000) return "anos-90";
  if (year < 2010) return "anos-2000";
  if (year < 2020) return "anos-2010";
  return "hoje";
}

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

/** O console do coração casa pelo nome salvo no Perfil, sem caixa alta. */
export function isHeartConsole(consoleName: string, heartConsole: string): boolean {
  return heartConsole.trim() !== "" && normalize(consoleName) === normalize(heartConsole);
}

/**
 * Agrupa por década em ordem de época; dentro da década, por ano de
 * lançamento (e nome, no empate). O console do coração vem primeiro na
 * década dele. Décadas vazias (ex.: busca sem resultado nelas) somem.
 */
export function groupConsolesByDecade(
  items: ConsoleLogo[],
  heartConsole = "",
): ConsoleDecade[] {
  return DECADE_ORDER.map((decade) => {
    const inDecade = items
      .filter((c) => consoleDecadeId(c.name) === decade.id)
      .sort((a, b) => {
        const heartA = isHeartConsole(a.name, heartConsole) ? 0 : 1;
        const heartB = isHeartConsole(b.name, heartConsole) ? 0 : 1;
        if (heartA !== heartB) return heartA - heartB;
        const yearA = CONSOLE_LAUNCH_YEAR[a.name] ?? Number.MAX_SAFE_INTEGER;
        const yearB = CONSOLE_LAUNCH_YEAR[b.name] ?? Number.MAX_SAFE_INTEGER;
        return yearA - yearB || a.name.localeCompare(b.name);
      });
    return { ...decade, items: inDecade };
  }).filter((decade) => decade.items.length > 0);
}
