import { useCallback, useEffect, useState } from "react";

/**
 * O que cada loja mostra: a arte da parede e os jogos de exemplo. Nesta
 * fase a conexão é simulada; no app de Windows, `games` vem da conta da
 * pessoa (Steam e Epic) ou dos jogos achados no PC (as outras).
 */
export type StoreGame = { id: string; title: string; cover: string };

export type StoreShow = {
  /** "da Steam", "do Xbox". */
  of: string;
  /** Arte larga do jogo que representa a loja. */
  art: string;
  /** Onde está o personagem na arte, da esquerda pra direita. */
  focus: string;
  games: StoreGame[];
  /** Quantos dos primeiros já aparecem instalados. */
  installed: number;
};

const STEAM = "https://cdn.cloudflare.steamstatic.com/steam/apps";
const hero = (app: number) => `${STEAM}/${app}/library_hero.jpg`;
const game = (app: number, title: string): StoreGame => ({
  id: String(app),
  title,
  cover: `${STEAM}/${app}/library_600x900.jpg`,
});

export const STORE_SHOWS: Record<string, StoreShow> = {
  steam: {
    of: "da Steam",
    art: hero(220),
    focus: "80%",
    installed: 3,
    games: [
      game(730, "Counter-Strike 2"),
      game(220, "Half-Life 2"),
      game(413150, "Stardew Valley"),
      game(620, "Portal 2"),
      game(550, "Left 4 Dead 2"),
      game(1245620, "Elden Ring"),
      game(292030, "The Witcher 3: Wild Hunt"),
      game(1086940, "Baldur's Gate 3"),
      game(1145360, "Hades"),
      game(367520, "Hollow Knight"),
      game(105600, "Terraria"),
      game(1091500, "Cyberpunk 2077"),
    ],
  },
  epic: {
    of: "da Epic Games",
    art: "https://media.rawg.io/media/games/dcb/dcbb67f371a9a28ea38ffd73ee0f53f3.jpg",
    focus: "45%",
    installed: 2,
    games: [
      {
        id: "fortnite",
        title: "Fortnite",
        cover:
          "https://bunny-wp-pullzone-7qk5itcmbo.b-cdn.net/wp-content/uploads/2024/02/Fortnite-Battle-Royale_poster.jpg",
      },
      game(252950, "Rocket League"),
      game(271590, "Grand Theft Auto V"),
      game(1097150, "Fall Guys"),
      {
        id: "alan-wake-2",
        title: "Alan Wake 2",
        cover: "https://images.igdb.com/igdb/image/upload/t_cover_big_2x/co6jar.jpg",
      },
      game(870780, "Control"),
      game(397540, "Borderlands 3"),
      game(264710, "Subnautica"),
      game(381210, "Dead by Daylight"),
      game(504230, "Celeste"),
      game(1088850, "Guardians of the Galaxy"),
      game(289070, "Civilization VI"),
    ],
  },
  xbox: {
    of: "do Xbox",
    art: hero(1097840),
    focus: "43%",
    installed: 7,
    games: [
      game(976730, "Halo: The Master Chief Collection"),
      game(1551360, "Forza Horizon 5"),
      game(1097840, "Gears 5"),
      game(1172620, "Sea of Thieves"),
      game(782330, "DOOM Eternal"),
      game(1057090, "Ori and the Will of the Wisps"),
      game(1672970, "Minecraft Dungeons"),
    ],
  },
  ea: {
    of: "da EA",
    art: hero(1774580),
    focus: "51.5%",
    installed: 7,
    games: [
      game(1262560, "Need for Speed: Most Wanted"),
      game(1222670, "The Sims 4"),
      game(1774580, "Star Wars Jedi: Survivor"),
      game(1238080, "Burnout Paradise Remastered"),
      game(1238840, "Battlefield 1"),
      game(1328670, "Mass Effect Legendary Edition"),
      game(1693980, "Dead Space"),
    ],
  },
  battle: {
    of: "do Battle.net",
    art: hero(2344520),
    focus: "50%",
    installed: 6,
    games: [
      game(2344520, "Diablo IV"),
      game(2357570, "Overwatch 2"),
      {
        id: "diablo-3",
        title: "Diablo III: Eternal Collection",
        cover: "https://images.igdb.com/igdb/image/upload/t_cover_big_2x/co2dha.jpg",
      },
      game(1938090, "Call of Duty"),
      game(1378990, "Crash Bandicoot 4"),
      game(2395210, "Tony Hawk's Pro Skater 1 + 2"),
    ],
  },
  ubisoft: {
    of: "da Ubisoft",
    art: hero(2208920),
    focus: "65%",
    installed: 7,
    games: [
      game(33230, "Assassin's Creed II"),
      game(220240, "Far Cry 3"),
      game(359550, "Rainbow Six Siege"),
      game(2208920, "Assassin's Creed Valhalla"),
      game(582160, "Assassin's Creed Origins"),
      game(447040, "Watch Dogs 2"),
      game(552520, "Far Cry 5"),
    ],
  },
};

/** Loja conectada -> ids dos jogos instalados dela. */
export type Connections = Record<string, string[]>;

const STORAGE_KEY = "vyron.connections";

function loadConnections(): Connections {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
    if (!stored || typeof stored !== "object") return {};
    // Só lojas e jogos que ainda existem.
    return Object.fromEntries(
      Object.entries(stored).flatMap(([id, installed]) => {
        const show = Object.hasOwn(STORE_SHOWS, id) ? STORE_SHOWS[id] : undefined;
        if (!show || !Array.isArray(installed)) return [];
        const known = show.games.map((item) => item.id).filter((item) => installed.includes(item));
        return [[id, known] as const];
      }),
    );
  } catch {
    return {};
  }
}

/** Conexões simuladas, guardadas neste navegador. */
export function useConnections() {
  const [connections, setConnections] = useState<Connections>({});

  useEffect(() => {
    const load = () => setConnections(loadConnections());
    load();
    window.addEventListener("storage", load);
    return () => window.removeEventListener("storage", load);
  }, []);

  const change = useCallback((next: (current: Connections) => Connections) => {
    setConnections((current) => {
      const changed = next(current);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(changed));
      } catch {
        /* storage indisponível: vale só até fechar a tela */
      }
      return changed;
    });
  }, []);

  const connect = useCallback(
    (id: string) =>
      change((current) => {
        const show = STORE_SHOWS[id];
        if (!show) return current;
        return { ...current, [id]: show.games.slice(0, show.installed).map((item) => item.id) };
      }),
    [change],
  );
  const disconnect = useCallback(
    (id: string) =>
      change((current) =>
        Object.fromEntries(Object.entries(current).filter(([store]) => store !== id)),
      ),
    [change],
  );
  const install = useCallback(
    (id: string, gameId: string) =>
      change((current) => ({
        ...current,
        [id]: [...new Set([...(current[id] ?? []), gameId])],
      })),
    [change],
  );

  return { connections, connect, disconnect, install };
}

/** "12 jogos, 3 instalados" nas lojas de conta; nas do PC só entra o que está instalado. */
export function gameCount(id: string, installedIds: string[], fromAccount: boolean): string {
  const installed = installedIds.length;
  const total = STORE_SHOWS[id]?.games.length ?? 0;
  const label = installed === 1 ? "instalado" : "instalados";
  if (!fromAccount) return `${installed} ${installed === 1 ? "jogo" : "jogos"} ${label}`;
  return `${total} ${total === 1 ? "jogo" : "jogos"}, ${installed} ${label}`;
}

/* ---------- Conexões de verdade (app Windows) ---------- */

export type RealStoreGame = StoreGame & { path?: string; sizeBytes?: number };
export type RealStore = {
  id: string;
  installed: boolean;
  path: string;
  exe: string;
  games: RealStoreGame[];
};

type StoresBridge = {
  scan: () => Promise<Record<string, RealStore>>;
  openApp: (id: string) => Promise<unknown>;
  launchGame: (store: string, game: string) => Promise<unknown>;
};

export const storesBridge = (): StoresBridge | undefined =>
  typeof window === "undefined"
    ? undefined
    : (window as { vyronDesktop?: { stores?: StoresBridge } }).vyronDesktop?.stores;

const REAL_KEY = "vyron.connections.real.v1";
const STEAM_ID_KEY = "vyron.steam.id.v1";

function loadConnected(): string[] {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(REAL_KEY) ?? "[]");
    return Array.isArray(stored) ? stored.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

/**
 * No desktop: scan real das lojas + quem a pessoa conectou. Steam junta
 * os jogos locais com os da conta já ligada no Vyron Steam (mesma chave);
 * as outras conectam escaneando a biblioteca local, sem senha.
 * Na web devolve null e a tela segue simulada como antes.
 */
export function useRealStores() {
  const [stores, setStores] = useState<Record<string, RealStore> | null>(null);
  const [connected, setConnected] = useState<string[]>([]);
  const [scanning, setScanning] = useState(false);
  const [steamAccount, setSteamAccount] = useState<RealStoreGame[] | null>(null);
  const [steamNote, setSteamNote] = useState("");

  const scan = useCallback(async () => {
    const bridge = storesBridge();
    if (!bridge) return null;
    setScanning(true);
    try {
      const found = await bridge.scan();
      setStores(found);
      return found;
    } catch {
      return null;
    } finally {
      setScanning(false);
    }
  }, []);

  const loadSteamAccount = useCallback(async (input?: string) => {
    const saved = input?.trim() || window.localStorage.getItem(STEAM_ID_KEY) || "";
    if (!saved) {
      setSteamNote("Cole seu SteamID64 ou link do perfil pra trazer os jogos da conta.");
      return false;
    }
    try {
      const { getSteamOwnedGames } = await import("@/lib/steam-api");
      const result = await getSteamOwnedGames({ data: { steamId: saved } });
      if (!result.ok) {
        setSteamNote(
          result.error === "missing-key"
            ? "Conta Steam: falta a chave no servidor. Mostrando só os jogos deste PC."
            : result.error === "private"
              ? "Perfil Steam privado: mostrando só os jogos deste PC."
              : "Não achei esse perfil Steam. Mostrando só os jogos deste PC.",
        );
        return false;
      }
      window.localStorage.setItem(STEAM_ID_KEY, result.steamId);
      setSteamAccount(
        result.games.map((game) => ({
          id: String(game.app),
          title: game.title,
          cover:
            game.cover ||
            `https://cdn.cloudflare.steamstatic.com/steam/apps/${game.app}/library_600x900.jpg`,
        })),
      );
      setSteamNote("");
      return true;
    } catch {
      setSteamNote("A Steam não respondeu. Mostrando só os jogos deste PC.");
      return false;
    }
  }, []);

  useEffect(() => {
    if (!storesBridge()) return;
    setConnected(loadConnected());
    void scan();
  }, [scan]);

  useEffect(() => {
    if (connected.includes("steam") && steamAccount === null) void loadSteamAccount();
  }, [connected, steamAccount, loadSteamAccount]);

  const setConnectedSaved = useCallback((next: string[]) => {
    setConnected(next);
    try {
      window.localStorage.setItem(REAL_KEY, JSON.stringify(next));
    } catch {
      /* vale só até fechar */
    }
  }, []);

  const connectReal = useCallback(
    async (id: string, steamInput?: string) => {
      const found = await scan();
      if (!found?.[id]?.installed) return false;
      if (id === "steam") await loadSteamAccount(steamInput);
      setConnectedSaved([...new Set([...loadConnected(), id])]);
      return true;
    },
    [scan, loadSteamAccount, setConnectedSaved],
  );

  const disconnectReal = useCallback(
    (id: string) => setConnectedSaved(loadConnected().filter((item) => item !== id)),
    [setConnectedSaved],
  );

  /** Jogos pra mostrar: locais instalados + conta Steam (sem duplicar). */
  const gamesOf = useCallback(
    (id: string): { installed: RealStoreGame[]; account: RealStoreGame[] } => {
      const local = stores?.[id]?.games ?? [];
      if (id !== "steam" || !steamAccount) return { installed: local, account: [] };
      const localIds = new Set(local.map((game) => game.id));
      return {
        installed: local,
        account: steamAccount.filter((game) => !localIds.has(game.id)),
      };
    },
    [stores, steamAccount],
  );

  return {
    desktop: stores !== null || Boolean(storesBridge()),
    stores,
    connected,
    scanning,
    steamNote,
    scan,
    connectReal,
    disconnectReal,
    gamesOf,
  };
}
