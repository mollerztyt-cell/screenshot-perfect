import { useCallback, useEffect, useState } from "react";
import type { RoomArt } from "@/components/arena/multiplayer/living-room";

/**
 * Os jogos do Vyron Steam: só Steam. OWNED_GAMES e STORE_GAMES são o
 * exemplo de quando nada está ligado; com o SteamID colado na Biblioteca
 * os jogos vêm da conta (GetOwnedGames) e o Descobrir busca na loja
 * oficial (storesearch), os dois pelo servidor — ver src/lib/steam-api.ts.
 */
export type SteamGame = {
  id: string;
  app: number;
  title: string;
  line: string;
  cover: string;
  /** Plano B da capa (miniatura da loja), pra DLC/demo sem capa de biblioteca. */
  coverFallbacks: string[];
  art: RoomArt;
  /** A cor da capa: a tela inteira acende com ela. */
  tint: string;
  hours: number;
  /** Há quantos dias foi cada vez, da mais nova pra mais velha. */
  sessions: readonly number[];
  /** Conquistas: quantas tem, de quantas. */
  got: number;
  total: number;
  friends: readonly string[];
};

type Row = [
  app: number,
  title: string,
  tint: string,
  line: string,
  hours?: number,
  sessions?: number[],
  got?: number,
  total?: number,
  friends?: string[],
];

const CDN = "https://cdn.cloudflare.steamstatic.com/steam/apps";

/**
 * Capa vertical certa de jogo novo que já entrou guardado com a
 * miniatura deitada: o endereço antigo do CDN dá 404 pra ele e o
 * refresh pela API pode demorar ou falhar, então a capa em pé entra
 * na hora, sem rede. Se a Steam trocar o hash, o endereço novo que
 * vier da API (store_item_assets) ganha deste.
 */
const KNOWN_ART: Record<number, { cover: string; wide: string }> = {
  // PEAK
  3527290: {
    cover:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3527290/480bd879ac737921bfa2529a6fea15961267ad21/library_600x900.jpg?t=1797261619",
    wide: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3527290/d75184257596a3d2b402c58db0ef28844804e952/library_hero.jpg?t=1797261619",
  },
};

const hashedArt = (src: string | undefined): boolean =>
  Boolean(src?.includes("/store_item_assets/"));

/** Troca a capa guardada pela vertical certa, quando ela é conhecida. */
export function withKnownArt(game: SteamGame): SteamGame {
  const known = KNOWN_ART[game.app];
  if (!known || (hashedArt(game.cover) && hashedArt(game.art.wide))) return game;
  const cover = hashedArt(game.cover) ? game.cover : known.cover;
  const wide = hashedArt(game.art.wide) ? game.art.wide : known.wide;
  return {
    ...game,
    cover,
    coverFallbacks: (game.coverFallbacks ?? []).filter((src) => src !== cover),
    art: { ...game.art, cover, wide },
  };
}

const toGame = ([
  app,
  title,
  tint,
  line,
  hours = 0,
  sessions = [],
  got = 0,
  total = 0,
  friends = [],
]: Row): SteamGame => {
  const cover = `${CDN}/${app}/library_600x900.jpg`;
  return {
    id: `steam-${app}`,
    app,
    title,
    line,
    cover,
    coverFallbacks: [],
    art: { wide: `${CDN}/${app}/library_hero.jpg`, cover },
    tint,
    hours,
    sessions,
    got,
    total,
    friends,
  };
};

const owned: Row[] = [
  [
    730,
    "Counter-Strike 2",
    "#d18a3b",
    "Cinco contra cinco, uma bomba e nenhum segundo de paz.",
    412,
    [0, 1, 2, 4, 5, 7, 9, 12, 16, 21, 26, 33, 40, 47],
    1,
    1,
    ["Nozes", "Gacs"],
  ],
  [
    413150,
    "Stardew Valley",
    "#357bbd",
    "Largue o escritório, herde uma fazenda e perca a noção das horas.",
    87,
    [1, 3, 8, 9, 15, 22, 23, 37],
    21,
    49,
  ],
  [
    1145360,
    "Hades",
    "#b0452c",
    "Fuja do inferno. Morra. Discuta com seu pai. Tente de novo.",
    34,
    [2, 3, 6, 12, 19],
    19,
    49,
  ],
  [
    252950,
    "Rocket League",
    "#3550c0",
    "Futebol com carro a jato. É exatamente isso.",
    156,
    [4, 11, 18, 30, 44],
    44,
    88,
    ["Gacs"],
  ],
  [
    105600,
    "Terraria",
    "#35a566",
    "Cave, construa e descubra por que a noite dá medo.",
    61,
    [6, 7, 20, 34],
    38,
    115,
    ["Nozes"],
  ],
  [
    271590,
    "Grand Theft Auto V",
    "#b8542f",
    "Três ladrões, uma cidade inteira e péssimas ideias.",
    93,
    [10, 24, 41],
    26,
    77,
    ["Nozes"],
  ],
  [
    550,
    "Left 4 Dead 2",
    "#7f8a2c",
    "Quatro sobreviventes contra uma cidade inteira.",
    48,
    [13, 27, 52],
    33,
    101,
    ["Nozes", "Gacs"],
  ],
  [
    739630,
    "Phasmophobia",
    "#a8462f",
    "Entre na casa. Pergunte se tem alguém. Torça pra não ter.",
    22,
    [16, 25],
    14,
    54,
    ["Gacs"],
  ],
  [
    381210,
    "Dead by Daylight",
    "#547b9e",
    "Quatro fogem, um caça. Adivinhe quem se diverte mais.",
    39,
    [29, 48],
    52,
    255,
    ["Nozes", "Gacs"],
  ],
  [
    548430,
    "Deep Rock Galactic",
    "#bf7d36",
    "Anões mineradores contra insetos gigantes, no escuro.",
    17,
    [31, 32],
    9,
    69,
    ["Nozes"],
  ],
  [
    1172620,
    "Sea of Thieves",
    "#2f8a94",
    "Um navio, um mapa e amigos que não sabem remar.",
    26,
    [38, 71],
    41,
    296,
    ["Gacs"],
  ],
  [
    1426210,
    "It Takes Two",
    "#c68a47",
    "Só dá pra jogar em dupla. Escolha bem.",
    12,
    [45, 46, 53],
    13,
    20,
    ["Nozes"],
  ],
  [
    1174180,
    "Red Dead Redemption 2",
    "#c22f2f",
    "O fim do faroeste, contado sem pressa.",
    96,
    [95, 97, 101],
    51,
    51,
  ],
  [
    292030,
    "The Witcher 3",
    "#5f8790",
    "Cace monstros, procure sua filha, pare pra jogar cartas.",
    118,
    [140, 143, 160],
    78,
    78,
  ],
  [1693980, "Dead Space", "#9e7954", "Uma nave em silêncio. Quase.", 16, [170, 171], 48, 48],
  [
    620,
    "Portal 2",
    "#2f6f9e",
    "Buracos na parede e uma inteligência artificial ressentida.",
    14,
    [210, 212, 215],
    51,
    51,
  ],
  [220, "Half-Life 2", "#a86a35", "Um pé de cabra contra um império.", 13, [390, 392], 33, 33],
  [
    220240,
    "Far Cry 3",
    "#2c7f9e",
    "Férias numa ilha que deram muito errado.",
    21,
    [480, 483],
    52,
    52,
  ],
  [
    367520,
    "Hollow Knight",
    "#47808e",
    "Um reino de insetos em ruínas, lindo e sem piedade.",
    0,
    [],
    0,
    63,
  ],
  [
    268910,
    "Cuphead",
    "#c9a92c",
    "Desenho animado dos anos 30, dificuldade de verdade.",
    0,
    [],
    0,
    42,
    ["Nozes"],
  ],
  [504230, "Celeste", "#c04a5c", "Suba a montanha. Ela vai responder.", 0, [], 0, 32],
  [264710, "Subnautica", "#2a94bd", "O oceano é lindo até ficar fundo.", 0, [], 0, 17, ["Gacs"]],
  [
    383870,
    "Firewatch",
    "#d1842f",
    "Um verão sozinho numa torre, e uma voz no rádio.",
    0,
    [],
    0,
    10,
  ],
  [
    1057090,
    "Ori and the Will of the Wisps",
    "#4a56c8",
    "Uma floresta que parece pintura e corre como vento.",
    0,
    [],
    0,
    37,
  ],
  [
    870780,
    "Control",
    "#ad2c36",
    "Um prédio do governo que muda de forma quando você não olha.",
    0,
    [],
    0,
    67,
  ],
  [
    782330,
    "DOOM Eternal",
    "#b34a28",
    "O inferno veio pra Terra. Ele vai se arrepender.",
    0,
    [],
    0,
    62,
  ],
  [1237970, "Titanfall 2", "#a68860", "Um piloto, um robô gigante e uma amizade.", 0, [], 0, 50],
];

/** Não são da pessoa: aparecem na busca e no Descobrir, e abrem na loja oficial. */
const store: Row[] = [
  [1245620, "Elden Ring", "#b08848", "Um mundo aberto onde até a galinha te derruba."],
  [1086940, "Baldur's Gate 3", "#2c6a9e", "RPG de mesa sem precisar juntar o grupo no domingo."],
  [1551360, "Forza Horizon 5", "#5091c6", "O México inteiro como pista de corrida."],
  [1091500, "Cyberpunk 2077", "#c2b92f", "A cidade do futuro, com os problemas de sempre."],
  [582010, "Monster Hunter: World", "#6d99be", "O bicho é enorme. A espada também."],
  [289070, "Civilization VI", "#9e7443", "Só mais um turno, às quatro da manhã."],
  [359550, "Rainbow Six Siege", "#9e6c2c", "Toda parede é uma porta que ainda não abriu."],
  [1097150, "Fall Guys", "#d1609a", "Sessenta jujubas e uma coroa."],
  [1222670, "The Sims 4", "#3f9e5a", "Construa a casa dos sonhos e esqueça a escada."],
  [1172470, "Apex Legends", "#b23a30", "Três contra todos, deslizando ladeira abaixo."],
];

export const OWNED_GAMES: readonly SteamGame[] = owned.map(toGame);
export const STORE_GAMES: readonly SteamGame[] = store.map(toGame);

/** Cores pra capa acender a tela quando o jogo vem da Steam de verdade. */
const TINTS = [
  "#b08848",
  "#2c6a9e",
  "#a8462f",
  "#357bbd",
  "#35a566",
  "#c04a5c",
  "#547b9e",
  "#bf7d36",
] as const;

/** Jogo vindo da API da Steam (loja ou biblioteca da conta). */
export function steamApiGame(
  app: number,
  title: string,
  extra: {
    line?: string;
    minutes?: number;
    lastPlayed?: number;
    image?: string;
    /** Capa/arte certas da API de assets (jogo novo: caminho com hash). */
    cover?: string;
    wide?: string;
  } = {},
): SteamGame {
  const days =
    extra.lastPlayed && extra.lastPlayed > 0
      ? Math.max(0, Math.floor((Date.now() / 1000 - extra.lastPlayed) / 86400))
      : undefined;
  const game = toGame([
    app,
    title,
    TINTS[app % TINTS.length] ?? "#547b9e",
    extra.line ?? "",
    Math.round((extra.minutes ?? 0) / 60),
    days === undefined ? [] : [days],
  ]);
  // A capa certa é a library_600x900 que a API de assets devolve (com
  // hash no caminho). Sem ela, o endereço antigo do CDN — que em jogo
  // novo dá 404 — e por fim a miniatura deitada da loja, que é o plano
  // B de DLC/demo sem capa de biblioteca.
  const known = KNOWN_ART[app];
  const cover = hashedArt(extra.cover) ? extra.cover! : known?.cover || extra.cover || game.cover;
  const wide = hashedArt(extra.wide) ? extra.wide! : known?.wide || extra.wide || game.art.wide;
  return {
    ...game,
    cover,
    coverFallbacks: [...new Set([game.cover, extra.image].filter((src): src is string => Boolean(src) && src !== cover))],
    art: {
      wide,
      cover,
      fallbacks: [...new Set([game.art.wide, extra.image].filter((src): src is string => Boolean(src) && src !== wide && src !== cover))],
    },
  };
}

export const storeUrl = (game: SteamGame) => `https://store.steampowered.com/app/${game.app}/`;
export const storeSearchUrl = (term: string) =>
  `https://store.steampowered.com/search/?term=${encodeURIComponent(term)}`;

/** Sem acento e sem maiúscula, pra busca achar do jeito que a pessoa digita. */
export const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

/** Começo do nome vale mais que o meio; "gta" e "rdr2" acham pelas iniciais. */
export function matchScore(game: SteamGame, term: string): number {
  const title = plain(game.title);
  if (title.startsWith(term)) return 3;
  if (title.split(/[\s:-]+/).some((word) => word.startsWith(term))) return 2;
  const initials = title
    .split(/[\s:-]+/)
    .map((word) => (/^\d+$/.test(word) ? word : (word[0] ?? "")))
    .join("");
  if (term.length > 1 && initials.startsWith(term)) return 2;
  // Palavras soltas, em qualquer ordem: "counter 2", "zero dawn horizon".
  return term.split(/\s+/).every((word) => title.includes(word)) ? 1 : 0;
}

export function daysAgo(days: number | undefined): string {
  if (days === undefined) return "nunca";
  if (days <= 0) return "hoje";
  if (days === 1) return "ontem";
  if (days < 30) return `há ${days} dias`;
  const months = Math.round(days / 30);
  if (months < 12) return `há ${months} ${months === 1 ? "mês" : "meses"}`;
  const years = Math.max(1, Math.floor(days / 365));
  return `há ${years} ${years > 1 ? "anos" : "ano"}`;
}

export const hoursLabel = (hours: number) =>
  hours === 0 ? "nenhum" : `${hours} ${hours === 1 ? "hora" : "horas"}`;

const REMOVED_KEY = "vyron.steam.removed.v1";
const FAVORITES_KEY = "vyron.steam.favorites.v1";
const WISHES_KEY = "vyron.steam.wishes.v1";
const ADDED_KEY = "vyron.steam.added.v1";
const WISH_GAMES_KEY = "vyron.steam.wish-games.v1";

function loadIds(key: string): string[] {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    if (!Array.isArray(saved)) return [];
    return [...new Set(saved.filter((id): id is string => typeof id === "string"))];
  } catch {
    return [];
  }
}

function useIds(key: string) {
  const [ids, setIds] = useState<readonly string[]>([]);
  useEffect(() => setIds(loadIds(key)), [key]);
  const change = useCallback(
    (next: (current: readonly string[]) => readonly string[]) =>
      setIds((current) => {
        const list = next(current);
        try {
          window.localStorage.setItem(key, JSON.stringify(list));
        } catch {
          // Sem armazenamento: vale só nesta visita.
        }
        return list;
      }),
    [key],
  );
  const toggle = useCallback(
    (id: string) =>
      change((list) => (list.includes(id) ? list.filter((item) => item !== id) : [id, ...list])),
    [change],
  );
  return { ids, change, toggle };
}

/**
 * Remover tira só desta área: o jogo continua na conta da Steam.
 * `source` são os jogos da conta quando o SteamID está ligado;
 * sem ele, os de exemplo.
 */
function loadGames(key: string): SteamGame[] {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    if (!Array.isArray(saved)) return [];
    return saved
      .filter(
        (g): g is SteamGame =>
          !!g && typeof g === "object" && typeof (g as SteamGame).app === "number" && typeof (g as SteamGame).title === "string",
      )
      .map(withKnownArt);
  } catch { return []; }
}

export function useSteamLibrary(source: readonly SteamGame[] = OWNED_GAMES) {
  const [added, setAdded] = useState<readonly SteamGame[]>([]);
  const [wishGames, setWishGames] = useState<readonly SteamGame[]>([]);
  useEffect(() => {
    setAdded(loadGames(ADDED_KEY));
    setWishGames(loadGames(WISH_GAMES_KEY));
  }, []);
  const removed = useIds(REMOVED_KEY);
  const favorites = useIds(FAVORITES_KEY);
  const wishes = useIds(WISHES_KEY);
  const { change } = removed;
  const remove = useCallback(
    (id: string) => change((list) => [id, ...list.filter((item) => item !== id)]),
    [change],
  );
  const restore = useCallback(
    (ids: readonly string[]) => change((list) => list.filter((item) => !ids.includes(item))),
    [change],
  );
  const all = [...added.filter((g) => !source.some((o) => o.app === g.app)), ...source];
  const add = useCallback((game: SteamGame) => {
    const entry: SteamGame = { ...game, line: "Na sua biblioteca.", hours: 0, sessions: [] };
    setAdded((current) => {
      const list = [entry, ...current.filter((g) => g.app !== entry.app)];
      try { window.localStorage.setItem(ADDED_KEY, JSON.stringify(list)); } catch {}
      return list;
    });
    change((list) => list.filter((id) => id !== entry.id));
  }, [change]);
  const saveWishGames = useCallback((games: readonly SteamGame[]) => {
    setWishGames(games);
    try {
      window.localStorage.setItem(WISH_GAMES_KEY, JSON.stringify(games));
    } catch {
      // Sem armazenamento: vale só nesta visita.
    }
  }, []);
  const rememberWishGames = useCallback((games: readonly SteamGame[]) => {
    if (games.length === 0) return;
    setWishGames((current) => {
      const known = new Set(current.map((game) => game.id));
      const next = [...current, ...games.filter((game) => !known.has(game.id))];
      try {
        window.localStorage.setItem(WISH_GAMES_KEY, JSON.stringify(next));
      } catch {
        // Sem armazenamento: vale só nesta visita.
      }
      return next;
    });
  }, []);
  const toggleWish = useCallback(
    (game: SteamGame) => {
      const wished = wishes.ids.includes(game.id);
      wishes.toggle(game.id);
      saveWishGames(
        wished
          ? wishGames.filter((item) => item.id !== game.id)
          : [game, ...wishGames.filter((item) => item.id !== game.id)],
      );
    },
    [saveWishGames, wishGames, wishes],
  );
  /** Troca capa/arte dos guardados pelas certas (jogo novo, caminho com hash). */
  const refreshArt = useCallback((fresh: readonly SteamGame[]) => {
    if (fresh.length === 0) return;
    const byApp = new Map(fresh.map((game) => [game.app, game]));
    const merge = (list: readonly SteamGame[]): SteamGame[] =>
      list.map((game) => {
        const next = byApp.get(game.app);
        if (!next) return game;
        /* Capa com hash nunca volta pro endereço antigo do CDN (404 em
           jogo novo): refresh que só trouxe a arte deitada não apaga a
           capa em pé que já estava certa. */
        const cover = hashedArt(next.cover) || !hashedArt(game.cover) ? next.cover : game.cover;
        const wide =
          hashedArt(next.art.wide) || !hashedArt(game.art.wide) ? next.art.wide : game.art.wide;
        if (cover === game.cover && wide === game.art.wide) return game;
        return {
          ...game,
          cover,
          coverFallbacks: cover === next.cover ? next.coverFallbacks : game.coverFallbacks,
          art: { ...next.art, cover, wide },
        };
      });
    setAdded((current) => {
      const list = merge(current);
      try { window.localStorage.setItem(ADDED_KEY, JSON.stringify(list)); } catch {}
      return list;
    });
    setWishGames((current) => {
      const list = merge(current);
      try { window.localStorage.setItem(WISH_GAMES_KEY, JSON.stringify(list)); } catch {}
      return list;
    });
  }, []);
  return {
    games: all.filter((game) => !removed.ids.includes(game.id)),
    removed: removed.ids.flatMap((id) => all.find((game) => game.id === id) ?? []),
    removedIds: removed.ids,
    /** Adicionados pelo Descobrir, do mais novo pro mais velho. */
    added: added.filter((game) => !removed.ids.includes(game.id)),
    add,
    remove,
    restore,
    favorites: favorites.ids,
    toggleFavorite: favorites.toggle,
    favoriteAll: (ids: readonly string[]) =>
      favorites.change((list) => [...new Set([...ids, ...list])]),
    wishes: wishes.ids,
    wishGames: wishGames.filter((game) => wishes.ids.includes(game.id)),
    toggleWish,
    rememberWishGames,
    refreshArt,
  };
}
