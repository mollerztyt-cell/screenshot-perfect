import { createServerFn } from "@tanstack/react-start";

/**
 * Ponte com a Steam, sempre pelo servidor.
 *
 * A chave da Steam Web API (STEAM_API_KEY) vive só no servidor — nos
 * Secrets do Lovable / variável de ambiente do deploy — e nunca entra no
 * código que vai pro navegador. Sem a chave configurada, a Biblioteca
 * responde "missing-key" e a tela continua com os jogos de exemplo.
 * A busca da loja (storesearch) não precisa de chave, mas também passa
 * pelo servidor porque a loja não libera CORS pro navegador.
 */

export type SteamStoreItem = {
  app: number;
  title: string;
  /** Preço já formatado em R$, ou "" quando é grátis/sem preço. */
  price: string;
  /**
   * A miniatura da loja (tiny_image). DLC e demo não têm capa de
   * biblioteca (library_600x900/library_hero dão 404), mas essa sempre
   * existe: é o plano B da capa. "" quando a loja não manda.
   */
  image: string;
  /**
   * A capa de biblioteca certa (library_600x900). Jogo novo não tem
   * essa arte no CDN antigo (dá 404 e a tela caía na miniatura deitada,
   * ampliada e cortada): o endereço certo tem um hash no meio e só a
   * API de assets da loja devolve. "" quando não veio.
   */
  cover: string;
  /** A arte deitada de biblioteca (library_hero), idem. */
  wide: string;
};

export type SteamOwnedItem = {
  app: number;
  title: string;
  /** Minutos jogados no total. */
  minutes: number;
  /** Última vez que abriu (segundos desde 1970), 0 se nunca. */
  lastPlayed: number;
  /** Capa e arte de biblioteca certas (ver SteamStoreItem.cover). */
  cover: string;
  wide: string;
};

export type SteamOwnedResult =
  | { ok: true; steamId: string; games: SteamOwnedItem[] }
  | {
      ok: false;
      error: "missing-key" | "bad-id" | "private" | "steam-down";
    };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/**
 * Aceita o que a pessoa colar: o SteamID64 (17 números), o link do
 * perfil (steamcommunity.com/profiles/… ou /id/…) ou só o nome do
 * perfil. Devolve o ID pronto ou o nome pra resolver na Steam.
 */
export function parseSteamIdInput(
  input: string,
): { steamId: string } | { vanity: string } | null {
  const text = input.trim();
  if (/^\d{17}$/.test(text)) return { steamId: text };
  const profile = text.match(/steamcommunity\.com\/profiles\/(\d{17})/i);
  if (profile?.[1]) return { steamId: profile[1] };
  const named = text.match(/steamcommunity\.com\/id\/([\w-]+)/i);
  if (named?.[1]) return { vanity: named[1] };
  if (/^[\w-]{2,64}$/.test(text)) return { vanity: text };
  return null;
}

const reais = (cents: unknown): string =>
  typeof cents === "number" && cents > 0
    ? (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
    : "";

/** Resposta do storesearch → lista limpa. */
export function parseStoreSearch(json: unknown): SteamStoreItem[] {
  if (!isRecord(json) || !Array.isArray(json["items"])) return [];
  const items: SteamStoreItem[] = [];
  for (const item of json["items"]) {
    if (!isRecord(item)) continue;
    const app = item["id"];
    const title = item["name"];
    if (typeof app !== "number" || typeof title !== "string" || !title) continue;
    const price = isRecord(item["price"]) ? reais(item["price"]["final"]) : "";
    const image = typeof item["tiny_image"] === "string" ? item["tiny_image"] : "";
    items.push({ app, title, price, image, cover: "", wide: "" });
  }
  return items;
}

/**
 * Resposta do GetOwnedGames → lista limpa, ou null quando a Steam não
 * devolveu os jogos (perfil privado ou "detalhes dos jogos" fechados:
 * a resposta vem vazia, sem erro).
 */
export function parseOwnedGames(json: unknown): SteamOwnedItem[] | null {
  if (!isRecord(json) || !isRecord(json["response"])) return null;
  const games = json["response"]["games"];
  if (!Array.isArray(games)) return null;
  const items: SteamOwnedItem[] = [];
  for (const game of games) {
    if (!isRecord(game)) continue;
    const app = game["appid"];
    const title = game["name"];
    if (typeof app !== "number" || typeof title !== "string" || !title) continue;
    items.push({
      app,
      title,
      minutes: typeof game["playtime_forever"] === "number" ? game["playtime_forever"] : 0,
      lastPlayed: typeof game["rtime_last_played"] === "number" ? game["rtime_last_played"] : 0,
      cover: "",
      wide: "",
    });
  }
  return items;
}

const steamKey = (): string =>
  (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.[
    "STEAM_API_KEY"
  ] ?? "";


/**
 * Resposta do IStoreBrowseService/GetItems → capa e arte de cada jogo.
 * É daqui que sai o endereço com hash da library_600x900 dos jogos
 * novos; o caminho antigo do CDN dá 404 pra eles.
 */
export type SteamStoreAssets = {
  cover: string;
  wide: string;
  /** Miniatura deitada da loja (small_capsule/header): plano B da capa. */
  image: string;
  /** Nome do jogo: vem no próprio GetItems, sem precisar do appdetails. */
  title: string;
};

export function parseStoreAssets(json: unknown): Map<number, SteamStoreAssets> {
  const found = new Map<number, SteamStoreAssets>();
  if (!isRecord(json) || !isRecord(json["response"])) return found;
  const items = json["response"]["store_items"];
  if (!Array.isArray(items)) return found;
  for (const item of items) {
    if (!isRecord(item)) continue;
    const app = item["appid"];
    if (typeof app !== "number") continue;
    const assets = isRecord(item["assets"]) ? item["assets"] : {};
    const format = assets["asset_url_format"];
    const build = (file: unknown): string =>
      typeof file === "string" && file && typeof format === "string"
        ? `https://shared.akamai.steamstatic.com/store_item_assets/${format.replace("${FILENAME}", file)}`
        : "";
    const cover = build(assets["library_capsule"]);
    const wide = build(assets["library_hero"]);
    const image = build(assets["small_capsule"]) || build(assets["header"]);
    const basic = isRecord(item["basic_info"]) ? item["basic_info"]["name"] : undefined;
    const title =
      typeof item["name"] === "string" && item["name"]
        ? item["name"]
        : typeof basic === "string"
          ? basic
          : "";
    if (cover || wide || title) found.set(app, { cover, wide, image, title });
  }
  return found;
}

/** Capa/arte certas de uma lista de jogos, em lotes. Falha vira vazio. */
async function fetchStoreAssets(
  apps: readonly number[],
): Promise<Map<number, SteamStoreAssets>> {
  const unique = [...new Set(apps)];
  const batches: number[][] = [];
  for (let i = 0; i < unique.length; i += 100) batches.push(unique.slice(i, i + 100));
  const results = await Promise.all(
    batches.map(async (batch) => {
      try {
        const input = {
          ids: batch.map((appid) => ({ appid })),
          context: { language: "portuguese", country_code: "BR" },
          data_request: { include_assets: true, include_basic_info: true },
        };
        const response = await fetch(
          `https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=${encodeURIComponent(JSON.stringify(input))}`,
          { headers: { accept: "application/json" } },
        );
        if (!response.ok) return new Map<number, SteamStoreAssets>();
        return parseStoreAssets(await response.json());
      } catch {
        return new Map<number, SteamStoreAssets>();
      }
    }),
  );
  const merged = new Map<number, SteamStoreAssets>();
  for (const result of results) for (const [app, art] of result) merged.set(app, art);
  return merged;
}

/** Põe capa/arte certas nos itens; quem não veio fica como estava. */
async function withStoreAssets<T extends { app: number; cover: string; wide: string }>(
  items: T[],
): Promise<T[]> {
  if (items.length === 0) return items;
  const assets = await fetchStoreAssets(items.map((item) => item.app));
  return items.map((item) => {
    const art = assets.get(item.app);
    return art ? { ...item, cover: art.cover, wide: art.wide } : item;
  });
}

/** Descobrir: busca na loja da Steam inteira, pelo nome digitado. */
export const searchSteamStore = createServerFn({ method: "GET" })
  .validator((data: unknown): { term: string } => {
    const term = isRecord(data) && typeof data["term"] === "string" ? data["term"].trim() : "";
    return { term: term.slice(0, 80) };
  })
  .handler(async ({ data }): Promise<SteamStoreItem[]> => {
    if (data.term.length < 2) return [];
    const url = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(data.term)}&l=portuguese&cc=BR`;
    const response = await fetch(url, { headers: { accept: "application/json" } });
    if (!response.ok) return [];
    return withStoreAssets(parseStoreSearch(await response.json()));
  });

/** Resposta do appdetails → nome e miniatura de cada jogo pedido. */
export function parseStoreDetails(json: unknown, apps: readonly number[]): SteamStoreItem[] {
  if (!isRecord(json)) return [];
  const items: SteamStoreItem[] = [];
  for (const app of apps) {
    const entry = json[String(app)];
    if (!isRecord(entry) || entry["success"] !== true || !isRecord(entry["data"])) continue;
    const data = entry["data"];
    const title = data["name"];
    if (typeof title !== "string" || !title) continue;
    const image = typeof data["header_image"] === "string" ? data["header_image"] : "";
    items.push({ app, title, price: "", image, cover: "", wide: "" });
  }
  return items;
}

/** Favoritos antigos do Descobrir: só o appid ficou guardado, busca o nome. */
export const getSteamStoreItems = createServerFn({ method: "GET" })
  .validator((data: unknown): { apps: number[] } => {
    const apps =
      isRecord(data) && Array.isArray(data["apps"])
        ? data["apps"].filter(
            (app): app is number => typeof app === "number" && Number.isInteger(app) && app > 0,
          )
        : [];
    return { apps: [...new Set(apps)].slice(0, 200) };
  })
  .handler(async ({ data }): Promise<SteamStoreItem[]> => {
    if (data.apps.length === 0) return [];
    /* Nome e capa vêm do GetItems, em lote. Antes isso passava pelo
       appdetails com todos os ids juntos — e o appdetails responde 400
       pra vários ids sem filtro, então com mais de um jogo guardado a
       resposta vinha vazia e a capa antiga (miniatura deitada) nunca
       era trocada pela library_600x900 certa. */
    const assets = await fetchStoreAssets(data.apps);
    const items = new Map<number, SteamStoreItem>();
    const missing: number[] = [];
    for (const app of data.apps) {
      const art = assets.get(app);
      if (art?.title) {
        items.set(app, {
          app,
          title: art.title,
          price: "",
          image: art.image,
          cover: art.cover,
          wide: art.wide,
        });
      } else {
        missing.push(app);
      }
    }
    /* Quem o GetItems não conhece: appdetails, um id por vez. */
    const details = await Promise.all(
      missing.map(async (app): Promise<SteamStoreItem[]> => {
        try {
          const url = `https://store.steampowered.com/api/appdetails?appids=${app}&l=portuguese&cc=BR`;
          const response = await fetch(url, { headers: { accept: "application/json" } });
          if (!response.ok) return [];
          return parseStoreDetails(await response.json(), [app]);
        } catch {
          return [];
        }
      }),
    );
    for (const detail of details.flat()) {
      const art = assets.get(detail.app);
      items.set(detail.app, {
        ...detail,
        image: detail.image || art?.image || "",
        cover: art?.cover ?? "",
        wide: art?.wide ?? "",
      });
    }
    /* Sem nome em lugar nenhum, mas com capa: devolve mesmo assim, pra
       capa guardada ser trocada (o nome guardado continua valendo). */
    for (const app of missing) {
      const art = assets.get(app);
      if (!items.has(app) && art && (art.cover || art.wide)) {
        items.set(app, {
          app,
          title: "",
          price: "",
          image: art.image,
          cover: art.cover,
          wide: art.wide,
        });
      }
    }
    return data.apps.flatMap((app) => items.get(app) ?? []);
  });

/** Biblioteca: os jogos da conta, pelo SteamID colado na tela. */
export const getSteamOwnedGames = createServerFn({ method: "GET" })
  .validator((data: unknown): { steamId: string } => ({
    steamId:
      isRecord(data) && typeof data["steamId"] === "string" ? data["steamId"].slice(0, 200) : "",
  }))
  .handler(async ({ data }): Promise<SteamOwnedResult> => {
    const key = steamKey();
    if (!key) return { ok: false, error: "missing-key" };
    const parsed = parseSteamIdInput(data.steamId);
    if (!parsed) return { ok: false, error: "bad-id" };

    let steamId = "steamId" in parsed ? parsed.steamId : "";
    if (!steamId && "vanity" in parsed) {
      const resolve = await fetch(
        `https://api.steampowered.com/ISteamUser/ResolveVanityURL/v1/?key=${key}&vanityurl=${encodeURIComponent(parsed.vanity)}`,
      );
      if (!resolve.ok) return { ok: false, error: "steam-down" };
      const json: unknown = await resolve.json();
      const found =
        isRecord(json) && isRecord(json["response"]) ? json["response"]["steamid"] : undefined;
      if (typeof found !== "string") return { ok: false, error: "bad-id" };
      steamId = found;
    }

    const response = await fetch(
      `https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?key=${key}&steamid=${steamId}&include_appinfo=1&include_played_free_games=1&format=json`,
    );
    if (!response.ok) return { ok: false, error: "steam-down" };
    const games = parseOwnedGames(await response.json());
    if (!games) return { ok: false, error: "private" };
    return { ok: true, steamId, games: await withStoreAssets(games) };
  });
