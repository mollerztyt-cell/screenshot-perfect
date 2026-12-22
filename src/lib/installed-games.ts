export type InstalledGame = {
  id: string;
  title: string;
  console: string;
  cover: string;
  /** Arte larga (background_image) pro fundo do Big Picture. */
  wideArt?: string;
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

function setItemSafe(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    // Storage unavailable (private mode, quota): keep the in-memory list.
    return false;
  }
}

export function saveInstalledGames(games: InstalledGame[]): void {
  if (typeof window === "undefined") return;
  if (!setItemSafe(INSTALLED_GAMES_STORAGE_KEY, JSON.stringify(games))) return;
  // A saved list is authoritative: mark it seeded so a later load never
  // injects the example games into it (e.g. save([]) before first load).
  setItemSafe(INSTALLED_GAMES_SEED_KEY, "1");
  setItemSafe(INSTALLED_GAMES_SEED_V2_KEY, "1");
}

/**
 * One stored entry, cleaned: required fields must be non-empty strings,
 * optional fields with the wrong type are dropped instead of crashing
 * the screens that sort/render them (lastPlayedAt.localeCompare etc.).
 */
function sanitizeInstalledGame(value: unknown): InstalledGame | null {
  if (!value || typeof value !== "object") return null;
  const g = value as Partial<InstalledGame>;
  if (
    typeof g.id !== "string" ||
    typeof g.title !== "string" ||
    typeof g.console !== "string" ||
    typeof g.cover !== "string" ||
    !g.id.trim() ||
    !g.title.trim() ||
    !g.console.trim() ||
    !g.cover.trim()
  ) {
    return null;
  }
  const iso = (v: unknown) =>
    typeof v === "string" && Number.isFinite(Date.parse(v)) ? v : undefined;
  return {
    id: g.id.trim(),
    title: g.title.trim(),
    console: g.console.trim(),
    cover: g.cover.trim(),
    ...(typeof g.wideArt === "string" && g.wideArt.trim() ? { wideArt: g.wideArt.trim() } : {}),
    ...(typeof g.favorite === "boolean" ? { favorite: g.favorite } : {}),
    ...(iso(g.lastPlayedAt) ? { lastPlayedAt: iso(g.lastPlayedAt) } : {}),
    ...(typeof g.playMinutes === "number" &&
    Number.isFinite(g.playMinutes) &&
    g.playMinutes >= 0
      ? { playMinutes: g.playMinutes }
      : {}),
    ...(iso(g.installedAt) ? { installedAt: iso(g.installedAt) } : {}),
  };
}

/**
 * Installed games come from the desktop app, which writes this list to
 * localStorage. In the web prototype the list is seeded once with example
 * games; removing them does not bring them back. Lists seeded before the
 * Resident Evil 4 example existed (they still carry The Warriors example)
 * get it added once (seed v2); a real list without the examples is never
 * given one. A failed write (quota/private mode) never discards the list
 * that was read or seeded.
 */
export function loadInstalledGames(): InstalledGame[] {
  if (typeof window === "undefined") return [];
  let raw: string | null;
  let seededV1: string | null;
  let seededV2: string | null;
  try {
    raw = window.localStorage.getItem(INSTALLED_GAMES_STORAGE_KEY);
    seededV1 = window.localStorage.getItem(INSTALLED_GAMES_SEED_KEY);
    seededV2 = window.localStorage.getItem(INSTALLED_GAMES_SEED_V2_KEY);
  } catch {
    return [];
  }
  if (!raw) {
    if (seededV2 || seededV1) {
      // Already seeded once and the list is gone: do not resurrect examples.
      setItemSafe(INSTALLED_GAMES_SEED_V2_KEY, "1");
      return [];
    }
    const seeded = exampleInstalledGames();
    saveInstalledGames(seeded);
    return seeded;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  const seen = new Set<string>();
  const games: InstalledGame[] = [];
  for (const entry of parsed) {
    const game = sanitizeInstalledGame(entry);
    if (!game || seen.has(game.id)) continue;
    seen.add(game.id);
    games.push(game);
  }
  if (!seededV2) {
    setItemSafe(INSTALLED_GAMES_SEED_V2_KEY, "1");
    const isPreV2Seed =
      games.some((g) => g.id === "example-the-warriors-ps2") &&
      !games.some((g) => g.id === "resident-evil-4-ps2");
    if (isPreV2Seed) {
      const migrated = [exampleResidentEvil4(), ...games];
      saveInstalledGames(migrated);
      return migrated;
    }
  }
  return games;
}

/** Demo data, only shown with ?demo=1 so the layout can be previewed. */
export function demoInstalledGames(): InstalledGame[] {
  return exampleInstalledGames();
}
