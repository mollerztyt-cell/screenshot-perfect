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

/**
 * Installed games come from the desktop app, which writes this list to
 * localStorage. In the web prototype the list is empty by default.
 */
export function loadInstalledGames(): InstalledGame[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(INSTALLED_GAMES_STORAGE_KEY);
    if (!raw) return [];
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
  const now = Date.now();
  return [
    {
      id: "demo-urban-reign",
      title: "Urban Reign",
      console: "PlayStation 2",
      cover: "https://images.launchbox-app.com/cb2ac85e-ef75-496c-b135-ead01fb1aa37.jpg",
      lastPlayedAt: new Date(now - 6 * 60_000).toISOString(),
    },
    {
      id: "demo-toy-story-3",
      title: "Toy Story 3 Complete Edition",
      console: "PlayStation 5",
      cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co4tr6.webp",
      lastPlayedAt: new Date(now - 24 * 60 * 60_000).toISOString(),
    },
  ];
}
