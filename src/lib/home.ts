import type { InstalledGame } from "@/lib/installed-games";

/** Lógica pura do Início (testável sem renderizar). */

/** "há 9 h", "há 2 dias", "agora há pouco" — como nos cartões do modelo. */
export function relativePlayedLabel(iso?: string, now: number = Date.now()): string {
  if (!iso || typeof iso !== "string") return "nunca jogado";
  const playedAt = new Date(iso).getTime();
  // Data inválida no storage não é "agora há pouco": é como nunca jogado.
  if (!Number.isFinite(playedAt)) return "nunca jogado";
  const diff = now - playedAt;
  if (diff < 60_000) return "agora há pouco";
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "há 1 dia";
  return `há ${days} dias`;
}

/**
 * Instalados já jogados, do mais recente pro mais antigo. Ordena pelo
 * instante (não pelo texto: fusos diferentes ordenam errado como
 * string), descarta data inválida/tipo errado vindo do storage e
 * não repete o mesmo jogo se a lista vier duplicada.
 */
export function recentlyPlayedGames(games: InstalledGame[], limit = 8): InstalledGame[] {
  const seen = new Set<string>();
  return games
    .map((game) => ({
      game,
      playedAt:
        typeof game.lastPlayedAt === "string" ? new Date(game.lastPlayedAt).getTime() : NaN,
    }))
    .filter(({ playedAt }) => Number.isFinite(playedAt))
    .sort((a, b) => b.playedAt - a.playedAt)
    .filter(({ game }) => {
      if (seen.has(game.id)) return false;
      seen.add(game.id);
      return true;
    })
    .slice(0, Math.max(0, limit))
    .map(({ game }) => game);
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
  playstation: "PlayStation",
  "nintendo 64": "Nintendo 64",
  "nintendo ds": "Nintendo DS",
  "nintendo 64dd": "Nintendo 64DD",
  "neo geo cd": "Neo Geo CD",
  "mega-cd": "Mega-CD",
  "neogeo pocket color": "NeoGeo Pocket Color",
  wonderswan: "WonderSwan",
  "wonderswan color": "WonderSwan Color",
  creativision: "CreatiVision",
};

const CONSOLE_ACRONYMS = new Set([
  "ps1", "ps2", "ps3", "ps4", "ps5", "psp", "nes", "3ds", "ds", "32x",
  "64dd", "gp32", "mame", "cps", "sg", "cdtv", "cd", "pv", "3do",
  "ii", "iii",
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
      // Caixa mista já vem certa da fonte ("WonderSwan", "A'Can",
      // "V.Smile", "PlayStation"): não achatar pra "Wonderswan".
      if (/[a-zà-ÿ]/.test(word) && /[A-ZÀ-Þ]/.test(word) && word !== word.toUpperCase()) {
        return word;
      }
      // Caixa alta/baixa: capitaliza por trecho, respeitando siglas
      // ("MEGA-CD" -> "Mega-CD", "PV-1000" -> "PV-1000",
      // "NEO·GEO" -> "Neo·Geo", "A'CAN" -> "A'Can").
      return word
        .split(/([-'.·])/)
        .map((part) => {
          if (!part || /^[-'.·]$/.test(part)) return part;
          if (CONSOLE_ACRONYMS.has(part.toLowerCase())) return part.toUpperCase();
          if (/^\d+$/.test(part)) return part;
          return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
        })
        .join("");
    })
    .join(" ");
}

/** Selo de nostalgia junto ao nome: "Começou no PS5". */
export function sinceConsoleLabel(consoleName: string): string {
  return `Começou no ${shortConsoleName(consoleName)}`;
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
    /^pc$|playstation|^ps[1-5]$|^psp$|xbox|gamecube|wii|dreamcast|saturn|mega-?cd|sega cd|3do|cd-i|neo.?geo cd|pc engine cd|jaguar cd|cdtv|atomiswave|naomi|cps|finalburn|mame|light gun/;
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

export type HomeRailTab = "tempo" | "chegados" | "memory";

/**
 * Aba inicial da fileira única: lembra a última usada; sem memória,
 * abre em "Do seu tempo" se há console do coração, senão em
 * "Recém-chegados".
 */
export function resolveHomeRailTab(
  stored: string | null,
  hasHeartConsole: boolean,
): HomeRailTab {
  if (stored === "tempo" || stored === "chegados" || stored === "memory") return stored;
  return hasHeartConsole ? "tempo" : "chegados";
}

/** Nome curto do console pra etiqueta embaixo da capa ("Switch 2"). */
export function shortConsoleName(platform: string): string {
  const name = platform.trim();
  const known: Record<string, string> = {
    "nintendo switch 2": "Switch 2",
    "switch 2": "Switch 2",
    "nintendo switch": "Switch",
    switch: "Switch",
    "playstation 5": "PS5",
    "playstation 4": "PS4",
    "playstation 3": "PS3",
    "playstation 2": "PS2",
    playstation: "PS1",
    "xbox series x|s": "Xbox Series",
    "xbox series": "Xbox Series",
    "nintendo 3ds": "3DS",
    "nintendo ds": "DS",
  };
  const hit = known[name.toLowerCase()];
  if (hit) return hit;
  // Só tira o "Nintendo" onde o resto se sustenta sozinho
  // (Switch/GameCube/Wii): "Nintendo 64" não pode virar só "64",
  // nem "NINTENDO DS" virar "Ds".
  const stripped = /^nintendo\s+(switch|gamecube|wii)\b/i.test(name)
    ? name.replace(/^nintendo\s+/i, "")
    : name;
  return displayConsoleName(stripped);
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
  "xbox series x|s",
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

/** Avisos internos do Início entre a faixa do perfil e a fileira. */
export const HOME_INSTALLED_GAMES_EVENT = "vyron:home-installed-games-changed";
export const HOME_HEART_CONSOLE_EVENT = "vyron:home-heart-console";

/**
 * A escolha do console do coração ficou gravada? Sem storage
 * (privado/cheio) `saveProfileConsole` não grava nada e a identidade
 * continua sem console: quem escolheu guarda a escolha só nesta
 * visita, senão o cartão de escolha volta na hora, em loop.
 * A chave espelha `PROFILE_STORAGE_KEY` de `@/lib/profile`.
 */
export function heartConsolePersisted(consoleName: string): boolean {
  try {
    const raw = window.localStorage.getItem("vyron-profile");
    if (!raw) return false;
    const saved: unknown = JSON.parse(raw);
    return (
      !!saved &&
      typeof saved === "object" &&
      (saved as { console?: unknown }).console === consoleName
    );
  } catch {
    return false;
  }
}
