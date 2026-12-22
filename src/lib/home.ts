import type { InstalledGame } from "@/lib/installed-games";

/** Lógica pura do Início (testável sem renderizar). */

/** "há 9 h", "há 2 dias", "agora há pouco" — como nos cartões do modelo. */
export function relativePlayedLabel(iso?: string, now: number = Date.now()): string {
  if (!iso) return "nunca jogado";
  const diff = now - new Date(iso).getTime();
  if (!Number.isFinite(diff) || diff < 60_000) return "agora há pouco";
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "há 1 dia";
  return `há ${days} dias`;
}

/** Instalados já jogados, do mais recente pro mais antigo. */
export function recentlyPlayedGames(games: InstalledGame[], limit = 8): InstalledGame[] {
  return [...games]
    .filter((g) => g.lastPlayedAt)
    .sort((a, b) => (b.lastPlayedAt ?? "").localeCompare(a.lastPlayedAt ?? ""))
    .slice(0, limit);
}

const DISPLAY_CONSOLE_NAMES: Record<string, string> = {
  "switch 2": "Switch 2",
  switch: "Switch",
  "xbox series": "Xbox Series",
  "xbox one": "Xbox One",
  "xbox 360": "Xbox 360",
  xbox: "Xbox",
  gamecube: "GameCube",
  dreamcast: "Dreamcast",
  "finalburn neo": "FinalBurn Neo",
  "neogeo pocket": "NeoGeo Pocket",
  supergrafx: "SuperGrafx",
  colecoVision: "ColecoVision",
  colecovision: "ColecoVision",
  "philips cd-i": "Philips CD-i",
  "game & watch": "Game & Watch",
  "pc engine": "PC Engine",
  "pc engine cd": "PC Engine CD",
  "wii u": "Wii U",
  wii: "Wii",
  "pokémon mini": "Pokémon mini",
  "game.com": "game.com",
  astrocade: "Astrocade",
};

const CONSOLE_ACRONYMS = new Set([
  "ps1", "ps2", "ps3", "ps4", "ps5", "psp", "nes", "3ds", "32x",
  "64dd", "gp32", "mame", "cps", "sg-1000", "cdtv", "cd-i",
]);

/**
 * Nome do console pra ler na tela, sem caixa alta: "SWITCH 2" vira
 * "Switch 2", "SUPER NINTENDO" vira "Super Nintendo" e siglas como
 * PS2/NES/PSP continuam siglas.
 */
export function displayConsoleName(consoleName: string): string {
  const name = consoleName.trim();
  const known = DISPLAY_CONSOLE_NAMES[name.toLowerCase()];
  if (known) return known;
  return name
    .split(/\s+/)
    .map((word) => {
      if (CONSOLE_ACRONYMS.has(word.toLowerCase())) return word.toUpperCase();
      if (/^\d+$/.test(word)) return word;
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(" ");
}

/** Selo de nostalgia ao lado do nome: "Desde o Switch 2". */
export function sinceConsoleLabel(consoleName: string): string {
  return `Desde o ${displayConsoleName(consoleName)}`;
}

export type SaveMediaKind = "disco" | "cartucho";

/**
 * Mídia que desliza pra fora da capa no cartão do save: disco nos
 * consoles de CD/DVD, cartucho nos de cartucho (Switch incluso, é cartão).
 * Nome desconhecido cai em cartucho, o desenho mais genérico.
 */
export function saveMediaKind(consoleName: string): SaveMediaKind {
  const name = consoleName
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
  const disc =
    /playstation|^ps[1-5]$|^psp$|xbox|gamecube|wii|dreamcast|saturn|mega-?cd|sega cd|3do|cd-i|neo.?geo cd|pc engine cd|jaguar cd|cdtv|atomiswave|naomi|cps|finalburn|mame|light gun/;
  return disc.test(name) ? "disco" : "cartucho";
}

/** O jogo do cartão "Continuar jogando": o último jogado, se houver. */
export function continueGame(games: InstalledGame[]): InstalledGame | null {
  return recentlyPlayedGames(games, 1)[0] ?? null;
}

/** As 12 opções do cartão "Qual foi seu primeiro console?", em ordem de época. */
export const FIRST_CONSOLE_OPTIONS = [
  "ATARI 2600",
  "Master System",
  "NES",
  "MEGA DRIVE",
  "SUPER NINTENDO",
  "GAME BOY",
  "PlayStation",
  "NINTENDO 64",
  "PS2",
  "GAME BOY ADVANCE",
  "PSP",
  "XBOX 360",
] as const;

export type HomeRailTab = "tempo" | "chegados";

/**
 * Aba inicial da fileira única: lembra a última usada; sem memória,
 * abre em "Do seu tempo" se há console do coração, senão em
 * "Recém-chegados".
 */
export function resolveHomeRailTab(
  stored: string | null,
  hasHeartConsole: boolean,
): HomeRailTab {
  if (stored === "tempo" || stored === "chegados") return stored;
  return hasHeartConsole ? "tempo" : "chegados";
}

/** Nome curto do console pra etiqueta embaixo da capa ("Switch 2"). */
export function shortConsoleName(platform: string): string {
  const name = platform.trim();
  const known: Record<string, string> = {
    "Nintendo Switch 2": "Switch 2",
    "SWITCH 2": "Switch 2",
    "Nintendo Switch": "Switch",
    SWITCH: "Switch",
    "PlayStation 5": "PS5",
    "PlayStation 4": "PS4",
    "PlayStation 3": "PS3",
    "PlayStation 2": "PS2",
    PlayStation: "PS1",
    "Xbox Series X|S": "Xbox Series",
    "Xbox Series": "Xbox Series",
    "Nintendo 3DS": "3DS",
    "Nintendo DS": "DS",
    "Super Nintendo": "Super Nintendo",
  };
  if (known[name]) return known[name];
  return displayConsoleName(name.replace(/^Nintendo\s+/i, ""));
}

/**
 * Consoles depois da geração do PS3/Xbox 360: neles a aba se chama
 * "Do <console>" e não há linha de subtítulo redundante.
 */
const POST_NOSTALGIA_CONSOLES = new Set([
  "switch 2",
  "nintendo switch 2",
  "switch",
  "nintendo switch",
  "ps5",
  "playstation 5",
  "ps4",
  "playstation 4",
  "xbox series",
  "xbox one",
  "wii u",
  "3ds",
  "nintendo 3ds",
]);

export function isNostalgicConsole(consoleName: string): boolean {
  return !POST_NOSTALGIA_CONSOLES.has(consoleName.trim().toLowerCase());
}

/** Nome da aba dos jogos do console do coração. */
export function homeRailTabLabel(consoleName: string | null): string {
  if (consoleName && !isNostalgicConsole(consoleName)) {
    return `Do ${displayConsoleName(consoleName)}`;
  }
  return "Do seu tempo";
}

/**
 * Subtítulo da aba do console do coração: nostálgico só até
 * PS3/Xbox 360; nos mais novos, nenhuma linha (a aba já diz tudo).
 */
export function fromYourTimeSubtitle(consoleName: string, title: string): string | null {
  return isNostalgicConsole(consoleName)
    ? `Jogos de ${title}, pra voltar pro quarto por um instante.`
    : null;
}

/** Um espaço do memory card: jogo recente, "+N" de excedente ou vazio. */
export type MemoryCardSlot =
  | { kind: "game"; game: InstalledGame }
  | { kind: "more"; count: number }
  | { kind: "empty" };

/**
 * Espaços do memory card no cartão do save: até 4 outros jogos
 * recentes (sem o save principal), completando com espaços vazios.
 * Se houver mais recentes do que espaços, o último espaço vira "+N",
 * com N = quantos jogos ficaram de fora (ex.: 5 recentes em 4 espaços
 * mostram 3 jogos + "+2").
 */
export function memoryCardSlots(
  games: InstalledGame[],
  selectedId: string | null,
  limit = 4,
): MemoryCardSlot[] {
  const others = recentlyPlayedGames(games, games.length).filter(
    (g) => g.id !== selectedId,
  );
  if (others.length > limit) {
    const visible = others.slice(0, Math.max(limit - 1, 0));
    return [
      ...visible.map((game): MemoryCardSlot => ({ kind: "game", game })),
      { kind: "more", count: others.length - visible.length },
    ];
  }
  return [
    ...others.map((game): MemoryCardSlot => ({ kind: "game", game })),
    ...Array.from({ length: limit - others.length }, (): MemoryCardSlot => ({ kind: "empty" })),
  ];
}
