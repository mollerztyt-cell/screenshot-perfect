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

/** Chave estável de um favorito (mesmo jogo no mesmo console = um só). */
export function favoriteKey(game: { title: string; console: string }): string {
  const norm = (s: string) =>
    s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  return `${norm(game.title)}|${norm(game.console)}`;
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
      const found = legacy.find((g) => g.id === item);
      game = found
        ? { id: found.id, title: found.title, cover: found.cover, console: found.platform }
        : { id: item, title: item, cover: "", console: "" };
    } else if (item && typeof item === "object") {
      const g = item as Partial<FavoriteGame>;
      if (typeof g.title === "string" && g.title.trim()) {
        game = {
          id: typeof g.id === "string" && g.id ? g.id : g.title,
          title: g.title,
          cover: typeof g.cover === "string" ? g.cover : "",
          console: typeof g.console === "string" ? g.console : "",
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

/** "9 min", "1 h", "2 h 5 min" — tempo de jogo legível. */
export function formatPlayMinutes(minutes: number): string {
  const total = Math.max(0, Math.round(minutes));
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
    totalMinutes: games.reduce((sum, g) => sum + (g.playMinutes ?? 0), 0),
    games: games.length,
    consoles: new Set(games.map((g) => shortConsoleName(g.console))).size,
    favorites: games.filter((g) => g.favorite).length,
  };
}

/** Jogo com mais minutos jogados; null se ninguém jogou ainda. */
export function mostPlayedGame(games: InstalledGame[]): InstalledGame | null {
  let best: InstalledGame | null = null;
  for (const game of games) {
    if ((game.playMinutes ?? 0) <= 0) continue;
    if (!best || (game.playMinutes ?? 0) > (best.playMinutes ?? 0)) best = game;
  }
  return best;
}

export type MostPlayedConsole = { console: string; minutes: number; games: number };

/** Console com mais minutos somados; null se ninguém jogou ainda. */
export function mostPlayedConsole(games: InstalledGame[]): MostPlayedConsole | null {
  const byConsole = new Map<string, MostPlayedConsole>();
  for (const game of games) {
    const name = shortConsoleName(game.console);
    const entry = byConsole.get(name) ?? { console: name, minutes: 0, games: 0 };
    entry.minutes += game.playMinutes ?? 0;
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
  const scale = Math.min(1, maxDimension / Math.max(width, height, 1));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}
