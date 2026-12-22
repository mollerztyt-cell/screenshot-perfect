import type { ConsoleLogo } from "@/lib/data";

/**
 * Seções da tela Consoles, por época, na divisão e na ordem pedidas.
 * São os 84 consoles da grade: nenhum some, nenhum repete (travado
 * por teste contra a lista `consoles`).
 */
export const CONSOLE_ERAS = [
  {
    id: "de-2010-pra-ca",
    label: "De 2010 pra cá",
    shortcut: "2010 pra cá",
    names: ["SWITCH 2", "SWITCH", "PS5", "XBOX SERIES", "PS4", "XBOX ONE", "Wii U", "3DS"],
  },
  {
    id: "anos-2000",
    label: "Anos 2000",
    shortcut: "Anos 2000",
    names: [
      "PS2",
      "PS3",
      "XBOX 360",
      "GAMECUBE",
      "XBOX",
      "Wii",
      "PSP",
      "NINTENDO DS",
      "GAME BOY ADVANCE",
      "WonderSwan Color",
      "Pokémon mini",
      "GP32",
      "V.SMILE",
    ],
  },
  {
    id: "anos-90",
    label: "Anos 90",
    shortcut: "Anos 90",
    names: [
      "PlayStation",
      "SUPER NINTENDO",
      "NINTENDO 64",
      "SEGA SATURN",
      "Dreamcast",
      "GAME BOY COLOR",
      "GAME GEAR",
      "MEGA-CD",
      "32X",
      "NEO·GEO CD",
      "3DO",
      "VIRTUAL BOY",
      "JAGUAR",
      "JAGUAR CD",
      "NEOGEO POCKET",
      "POCKET COLOR",
      "WonderSwan",
      "PHILIPS CD-i",
      "CDTV",
      "SEGA PICO",
      "64DD",
      "Satellaview",
      "SUFAMI TURBO",
      "CASIO LOOPY",
      "SUPER A'CAN",
      "SUPERVISION",
      "GAME MASTER",
      "game.com",
    ],
  },
  {
    id: "anos-70-e-80",
    label: "Anos 70 e 80",
    shortcut: "Anos 70 e 80",
    names: [
      "NES",
      "Master System",
      "MEGA DRIVE",
      "ATARI 2600",
      "GAME BOY",
      "PC Engine",
      "PC Engine CD",
      "SUPERGRAFX",
      "ATARI 5200",
      "ATARI 7800",
      "LYNX",
      "SG-1000",
      "DISK SYSTEM",
      "GAME & WATCH",
      "COLECOVISION",
      "INTELLIVISION",
      "ODYSSEY²",
      "VECTREX",
      "AMIGA",
      "CHANNEL F",
      "astrocade",
      "ARCADIA-2001",
      "Super Cassette Vision",
      "CASIO PV-1000",
      "CREATIVISION",
      "ADVENTURE VISION",
    ],
  },
  {
    id: "arcade",
    label: "Arcade",
    shortcut: "Arcade",
    names: [
      "MAME",
      "NEO GEO",
      "CPS I",
      "CPS II",
      "CPS III",
      "FINALBURN NEO",
      "NAOMI 2",
      "ATOMISWAVE",
      "LIGHT GUN",
    ],
  },
] as const;

export type ConsoleEraId = (typeof CONSOLE_ERAS)[number]["id"];

export type ConsoleEra = {
  /** "outros" só aparece se um console ficar fora da divisão por época. */
  id: ConsoleEraId | "outros";
  label: string;
  shortcut: string;
  items: ConsoleLogo[];
};

/** Seção grande mostra só os primeiros; o resto abre no "Ver os outros N". */
export const ERA_COLLAPSED_LIMIT = 14;
export const ERA_COLLAPSED_VISIBLE = 12;

export function eraVisibleItems<T>(items: T[], expanded: boolean): T[] {
  if (expanded || items.length <= ERA_COLLAPSED_LIMIT) return items;
  return items.slice(0, ERA_COLLAPSED_VISIBLE);
}

/**
 * Texto pronto pra busca: sem acento nem caixa, pontuação vira espaço
 * ("NEO·GEO CD" → "neo geo cd", "Spider-Man" → "spider man") e o
 * sobrescrito vira número ("ODYSSEY²" → "odyssey2").
 */
export function normalizeSearchText(value: string): string {
  return value
    .replace(/²/g, "2")
    .replace(/³/g, "3")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

const normalize = normalizeSearchText;

/**
 * A busca casa com o texto, sem acento/caixa/pontuação e também sem
 * os espaços: "switch2", "gameboy" e "spiderman" acham "SWITCH 2",
 * "GAME BOY" e "Spider-Man".
 */
export function searchTextMatches(text: string, query: string): boolean {
  const needle = normalize(query);
  // Busca só de pontuação ("-") não casa com tudo: não casa com nada.
  if (!needle) return query.trim() === "";
  const haystack = normalize(text);
  return (
    haystack.includes(needle) ||
    haystack.replace(/ /g, "").includes(needle.replace(/ /g, ""))
  );
}

/** O console do coração casa pelo nome salvo no Perfil, sem caixa alta. */
export function isHeartConsole(consoleName: string, heartConsole: string): boolean {
  const compact = (value: string) => normalize(value).replace(/ /g, "");
  return heartConsole.trim() !== "" && compact(consoleName) === compact(heartConsole);
}

/**
 * Busca de console pelo nome da grade e pelo nome completo
 * ("PS5" e "PlayStation 5", "SWITCH" e "Nintendo Switch"),
 * sem acento nem caixa.
 */
export function consoleMatchesSearch(
  consoleName: string,
  fullName: string | undefined,
  query: string,
): boolean {
  return (
    searchTextMatches(consoleName, query) ||
    (fullName !== undefined && searchTextMatches(fullName, query))
  );
}

/**
 * Agrupa os consoles nas seções por época, na ordem definida acima.
 * Console fora da divisão (não deveria existir) não some da tela:
 * cai numa seção "Outros consoles" no fim. Seção vazia some.
 */
export function groupConsolesByEra(items: ConsoleLogo[]): ConsoleEra[] {
  const byName = new Map(items.map((c) => [c.name, c]));
  const grouped = new Set<string>();
  const eras: ConsoleEra[] = CONSOLE_ERAS.map((era) => ({
    id: era.id,
    label: era.label,
    shortcut: era.shortcut,
    items: era.names.flatMap((name) => {
      const item = byName.get(name);
      if (!item) return [];
      grouped.add(name);
      return [item];
    }),
  })).filter((era) => era.items.length > 0);
  const ungrouped = [...byName.values()].filter((c) => !grouped.has(c.name));
  if (ungrouped.length > 0) {
    eras.push({
      id: "outros",
      label: "Outros consoles",
      shortcut: "Outros",
      items: ungrouped,
    });
  }
  return eras;
}
