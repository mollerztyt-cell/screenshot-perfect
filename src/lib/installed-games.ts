export type InstalledGame = {
  id: string;
  title: string;
  console: string;
  cover: string;
  favorite?: boolean;
  /** ISO date of last play session, if any. */
  lastPlayedAt?: string;
  /** Minutos jogados acumulados, quando o app registra. */
  playMinutes?: number;
  installedAt?: string;
};

export const INSTALLED_GAMES_STORAGE_KEY = "vyron.installedGames";
export const INSTALLED_GAMES_SEED_KEY = "vyron.installedGames.seeded.v1";
export const INSTALLED_GAMES_SEED_V2_KEY = "vyron.installedGames.seeded.v2";

/** Example installed game, so the "Meus jogos" area can be worked on. */
export function exampleInstalledGame(now = Date.now()): InstalledGame {
  return {
    id: "example-the-warriors-ps2",
    title: "The Warriors",
    console: "PlayStation 2",
    // Same cover as the PlayStation 2 catalog.
    cover: "https://images.launchbox-app.com/bb31d8db-eba5-4d54-b0d4-1b15bb6c2c44.jpg",
    lastPlayedAt: new Date(now - 9 * 60 * 60_000).toISOString(),
    playMinutes: 3,
    installedAt: new Date(now - 9 * 60 * 60_000).toISOString(),
  };
}

/**
 * Second example game, already installed in "Meus jogos". The simulated
 * download is a different game (see download-store.ts), so finishing it
 * adds a new entry instead of duplicating this one.
 */
export function exampleResidentEvil4(now = Date.now()): InstalledGame {
  return {
    id: "resident-evil-4-ps2",
    title: "Resident Evil 4",
    console: "PlayStation 2",
    // Same clean vertical cover as Downloads and the PS2 catalog.
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big_2x/co2wki.jpg",
    lastPlayedAt: new Date(now - 26 * 60 * 60_000).toISOString(),
    playMinutes: 6,
    installedAt: new Date(now - 26 * 60 * 60_000).toISOString(),
  };
}

/** Example installed games, in the order they appear when picking a game. */
export function exampleInstalledGames(now = Date.now()): InstalledGame[] {
  return [exampleResidentEvil4(now), exampleInstalledGame(now)];
}

export function saveInstalledGames(games: InstalledGame[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(INSTALLED_GAMES_STORAGE_KEY, JSON.stringify(games));
  } catch {
    // Storage unavailable (private mode, quota): keep the in-memory list.
  }
}

/**
 * Installed games come from the desktop app, which writes this list to
 * localStorage. In the web prototype the list is seeded once with example
 * games; removing them does not bring them back. Lists saved before the
 * Resident Evil 4 example existed get it added once (seed v2).
 */
export function loadInstalledGames(): InstalledGame[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(INSTALLED_GAMES_STORAGE_KEY);
    if (!raw) {
      if (window.localStorage.getItem(INSTALLED_GAMES_SEED_V2_KEY)) return [];
      const seeded = exampleInstalledGames();
      saveInstalledGames(seeded);
      window.localStorage.setItem(INSTALLED_GAMES_SEED_KEY, "1");
      window.localStorage.setItem(INSTALLED_GAMES_SEED_V2_KEY, "1");
      return seeded;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const games = parsed.filter(
      (g): g is InstalledGame =>
        !!g &&
        typeof g === "object" &&
        typeof (g as InstalledGame).id === "string" &&
        typeof (g as InstalledGame).title === "string" &&
        typeof (g as InstalledGame).console === "string" &&
        typeof (g as InstalledGame).cover === "string",
    );
    if (!window.localStorage.getItem(INSTALLED_GAMES_SEED_V2_KEY)) {
      window.localStorage.setItem(INSTALLED_GAMES_SEED_V2_KEY, "1");
      if (!games.some((g) => g.id === "resident-evil-4-ps2")) {
        const migrated = [exampleResidentEvil4(), ...games];
        saveInstalledGames(migrated);
        return migrated;
      }
    }
    return games;
  } catch {
    return [];
  }
}

/** Demo data, only shown with ?demo=1 so the layout can be previewed. */
export function demoInstalledGames(): InstalledGame[] {
  return exampleInstalledGames();
}
