import type { InstalledGame } from "@/lib/installed-games";
import { shortConsoleName } from "@/lib/home";

/** Lógica pura da tela Perfil (testável sem renderizar). */

/** Jogo favorito salvo no perfil: título, capa e console, não só o id. */
export type FavoriteGame = {
  id: string;
  title: string;
  cover: string;
  console: string;
};

export const MAX_FAVORITES = 6;

/**
 * Nome do console como aparece nas fontes (catálogo, Meus jogos,
 * grade de consoles) nem sempre é o mesmo texto: "PlayStation 2" e
 * "PS2", "Nintendo Switch" e "SWITCH", "Sega 32X" e "32X" são o
 * mesmo console. Sem canonizar, o mesmo jogo entrava duas vezes nos
 * favoritos (uma por fonte) e o seletor não marcava o já escolhido.
 */
const CONSOLE_ALIASES: Record<string, string> = {
  "sega 32x": "32x",
  "atari lynx": "lynx",
  "famicom disk system": "disk system",
  "neogeo pocket color": "pocket color",
  "commodore cdtv": "cdtv",
  "atari jaguar": "jaguar",
  "atari jaguar cd": "jaguar cd",
  "nintendo 64dd": "64dd",
};

/** Chave estável de um favorito (mesmo jogo no mesmo console = um só). */
export function favoriteKey(game: { title: string; console: string }): string {
  // Mesma normalização da busca: acento, caixa, apóstrofo e
  // pontuação/espaço repetido não criam um favorito "diferente"
  // ("Spider-Man" = "Spider Man", "Assassin's" = "Assassins").
  const norm = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/['’]/g, "")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
  const consoleName = norm(shortConsoleName(game.console));
  return `${norm(game.title)}|${CONSOLE_ALIASES[consoleName] ?? consoleName}`;
}

/**
 * Favoritos salvos em versões antigas eram só ids de `newArrivals`.
 * Converte pra objeto completo usando a lista antiga como dicionário;
 * id desconhecido é preservado (vira título) pra nada sumir do perfil.
 */
export function normalizeFavorites(
  raw: unknown,
  legacy: readonly { id: string; title: string; cover: string; platform: string }[],
): FavoriteGame[] {
  if (!Array.isArray(raw)) return [];
  const out: FavoriteGame[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    let game: FavoriteGame | null = null;
    if (typeof item === "string") {
      const id = item.trim();
      if (!id) continue;
      const found = legacy.find((g) => g.id === id);
      game = found
        ? { id: found.id, title: found.title, cover: found.cover, console: found.platform }
        : { id, title: id, cover: "", console: "" };
    } else if (item && typeof item === "object") {
      const g = item as Partial<FavoriteGame>;
      if (typeof g.title === "string" && g.title.trim()) {
        const title = g.title.trim();
        game = {
          id: typeof g.id === "string" && g.id.trim() ? g.id.trim() : title,
          title,
          cover: typeof g.cover === "string" ? g.cover.trim() : "",
          console: typeof g.console === "string" ? g.console.trim() : "",
        };
      }
    }
    if (!game) continue;
    const key = favoriteKey(game);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(game);
    if (out.length >= MAX_FAVORITES) break;
  }
  return out;
}

/** Minutos válidos de um jogo: negativo/NaN/Infinity do storage vira 0. */
function validMinutes(minutes: number | undefined): number {
  return typeof minutes === "number" && Number.isFinite(minutes) && minutes > 0 ? minutes : 0;
}

/** "9 min", "1 h", "2 h 5 min" — tempo de jogo legível. */
export function formatPlayMinutes(minutes: number): string {
  const total = Math.round(validMinutes(minutes));
  if (total < 60) return `${total} min`;
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

export type ProfileStats = {
  totalMinutes: number;
  games: number;
  consoles: number;
  favorites: number;
};

/** Números do perfil a partir dos jogos instalados (Meus jogos). */
export function profileStats(games: InstalledGame[]): ProfileStats {
  return {
    totalMinutes: games.reduce((sum, g) => sum + validMinutes(g.playMinutes), 0),
    games: games.length,
    // Console vazio não é um console; apelidos do mesmo console
    // ("PlayStation 2"/"PS2") contam uma vez só, via nome curto.
    consoles: new Set(games.map((g) => shortConsoleName(g.console)).filter(Boolean)).size,
    favorites: games.filter((g) => g.favorite).length,
  };
}

/** Jogo com mais minutos jogados; null se ninguém jogou ainda. */
export function mostPlayedGame(games: InstalledGame[]): InstalledGame | null {
  let best: InstalledGame | null = null;
  for (const game of games) {
    const minutes = validMinutes(game.playMinutes);
    if (minutes <= 0) continue;
    if (!best || minutes > validMinutes(best.playMinutes)) best = game;
  }
  return best;
}

export type MostPlayedConsole = { console: string; minutes: number; games: number };

/** Console com mais minutos somados; null se ninguém jogou ainda. */
export function mostPlayedConsole(games: InstalledGame[]): MostPlayedConsole | null {
  const byConsole = new Map<string, MostPlayedConsole>();
  for (const game of games) {
    const minutes = validMinutes(game.playMinutes);
    // "2 h em 3 jogos" conta só quem foi jogado: instalado e nunca
    // aberto não infla o número de jogos do console mais jogado.
    if (minutes <= 0) continue;
    const name = shortConsoleName(game.console);
    if (!name) continue;
    const entry = byConsole.get(name) ?? { console: name, minutes: 0, games: 0 };
    entry.minutes += minutes;
    entry.games += 1;
    byConsole.set(name, entry);
  }
  let best: MostPlayedConsole | null = null;
  for (const entry of byConsole.values()) {
    if (entry.minutes <= 0) continue;
    if (!best || entry.minutes > best.minutes) best = entry;
  }
  return best;
}

/** Tamanho final da foto/capa reduzida, mantendo a proporção. */
export function scaledImageSize(
  width: number,
  height: number,
  maxDimension: number,
): { width: number; height: number } {
  // Dimensão inválida (SVG sem tamanho intrínseco chega 0/NaN) não
  // pode virar canvas NaN/0: cai no mínimo 1×1 e quem chama rejeita.
  const safe = (n: number) => (Number.isFinite(n) && n > 0 ? n : 1);
  const w = safe(width);
  const h = safe(height);
  const scale = Math.min(1, safe(maxDimension) / Math.max(w, h, 1));
  return {
    width: Math.max(1, Math.round(w * scale)),
    height: Math.max(1, Math.round(h * scale)),
  };
}
