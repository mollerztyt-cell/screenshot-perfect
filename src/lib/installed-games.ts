export type InstalledGame = {
  id: string;
  title: string;
  console: string;
  cover: string;
  favorite?: boolean;
  /** ISO date of last play session, if any. */
  lastPlayedAt?: string;
  installedAt?: string;
};

export const INSTALLED_GAMES_STORAGE_KEY = "vyron.installedGames";
export const INSTALLED_GAMES_SEED_KEY = "vyron.installedGames.seeded.v1";

/** Example installed game, so the "Meus jogos" area can be worked on. */
export function exampleInstalledGame(now = Date.now()): InstalledGame {
  return {
    id: "example-the-warriors-ps2",
    title: "The Warriors",
    console: "PlayStation 2",
    // Same cover as the PlayStation 2 catalog.
    cover: "https://images.launchbox-app.com/bb31d8db-eba5-4d54-b0d4-1b15bb6c2c44.jpg",
    lastPlayedAt: new Date(now - 9 * 60 * 60_000).toISOString(),
    installedAt: new Date(now - 9 * 60 * 60_000).toISOString(),
  };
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
 * localStorage. In the web prototype the list is seeded once with an example
 * game; removing it does not bring it back.
 */
export function loadInstalledGames(): InstalledGame[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(INSTALLED_GAMES_STORAGE_KEY);
    if (!raw) {
      if (window.localStorage.getItem(INSTALLED_GAMES_SEED_KEY)) return [];
      const seeded = [exampleInstalledGame()];
      saveInstalledGames(seeded);
      window.localStorage.setItem(INSTALLED_GAMES_SEED_KEY, "1");
      return seeded;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (g): g is InstalledGame =>
        !!g &&
        typeof g === "object" &&
        typeof (g as InstalledGame).id === "string" &&
        typeof (g as InstalledGame).title === "string" &&
        typeof (g as InstalledGame).console === "string" &&
        typeof (g as InstalledGame).cover === "string",
    );
  } catch {
    return [];
  }
}

/** Demo data, only shown with ?demo=1 so the layout can be previewed. */
export function demoInstalledGames(): InstalledGame[] {
  return [exampleInstalledGame()];
}
