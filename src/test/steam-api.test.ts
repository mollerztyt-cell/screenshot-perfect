import { describe, expect, it } from "vitest";
import {
  parseOwnedGames,
  parseStoreAssets,
  parseSteamIdInput,
  parseStoreDetails,
  parseStoreSearch,
} from "@/lib/steam-api";
import { steamApiGame, withKnownArt } from "@/components/arena/steam/steam-games";

describe("SteamID colado", () => {
  it("aceita ID, link de perfil, link com nome e só o nome", () => {
    expect(parseSteamIdInput("76561198000000000")).toEqual({ steamId: "76561198000000000" });
    expect(parseSteamIdInput("https://steamcommunity.com/profiles/76561198000000000/")).toEqual({
      steamId: "76561198000000000",
    });
    expect(parseSteamIdInput("https://steamcommunity.com/id/junior/")).toEqual({
      vanity: "junior",
    });
    expect(parseSteamIdInput("junior")).toEqual({ vanity: "junior" });
    expect(parseSteamIdInput("  ")).toBeNull();
    expect(parseSteamIdInput("não é id!!")).toBeNull();
  });
});

describe("respostas da Steam", () => {
  it("storesearch vira lista com preço em reais", () => {
    expect(
      parseStoreSearch({
        total: 2,
        items: [
          {
            id: 1245620,
            name: "Elden Ring",
            price: { currency: "BRL", final: 24990 },
            tiny_image:
              "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1245620/capsule_231x87.jpg",
          },
          { id: 730, name: "Counter-Strike 2" },
          { id: "x", name: "quebrado" },
        ],
      }),
    ).toEqual([
      {
        app: 1245620,
        title: "Elden Ring",
        price: "R$ 249,90",
        image:
          "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1245620/capsule_231x87.jpg",
        cover: "",
        wide: "",
      },
      { app: 730, title: "Counter-Strike 2", price: "", image: "", cover: "", wide: "" },
    ]);
    expect(parseStoreSearch(null)).toEqual([]);
  });

  it("appdetails devolve nome e miniatura dos favoritos antigos", () => {
    expect(
      parseStoreDetails(
        {
          "447040": {
            success: true,
            data: { name: "Watch_Dogs® 2", header_image: "https://example.com/wd2.jpg" },
          },
          "1": { success: false },
        },
        [447040, 1, 2],
      ),
    ).toEqual([
      {
        app: 447040,
        title: "Watch_Dogs® 2",
        price: "",
        image: "https://example.com/wd2.jpg",
        cover: "",
        wide: "",
      },
    ]);
    expect(parseStoreDetails(null, [447040])).toEqual([]);
  });

  it("GetOwnedGames vira lista; perfil privado vem vazio e vira null", () => {
    expect(
      parseOwnedGames({
        response: {
          game_count: 1,
          games: [
            { appid: 730, name: "Counter-Strike 2", playtime_forever: 600, rtime_last_played: 10 },
          ],
        },
      }),
    ).toEqual([
      { app: 730, title: "Counter-Strike 2", minutes: 600, lastPlayed: 10, cover: "", wide: "" },
    ]);
    expect(parseOwnedGames({ response: {} })).toBeNull();
  });

  it("GetItems devolve a library_600x900 certa, com hash (jogo novo tipo PEAK)", () => {
    const assets = parseStoreAssets({
      response: {
        store_items: [
          {
            appid: 3527290,
            name: "PEAK",
            assets: {
              asset_url_format: "steam/apps/3527290/${FILENAME}?t=1797261619",
              library_capsule: "480bd879ac737921bfa2529a6fea15961267ad21/library_600x900.jpg",
              library_hero: "d75184257596a3d2b402c58db0ef28844804e952/library_hero.jpg",
              small_capsule: "capsule_231x87.jpg",
            },
          },
          { appid: 1, assets: {} },
        ],
      },
    });
    expect(assets.get(3527290)).toEqual({
      cover:
        "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3527290/480bd879ac737921bfa2529a6fea15961267ad21/library_600x900.jpg?t=1797261619",
      wide: "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3527290/d75184257596a3d2b402c58db0ef28844804e952/library_hero.jpg?t=1797261619",
      image:
        "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3527290/capsule_231x87.jpg?t=1797261619",
      title: "PEAK",
    });
    expect(parseStoreAssets(null).size).toBe(0);
  });

  it("PEAK guardado com miniatura deitada ganha a capa em pé, sem rede", () => {
    const stored = steamApiGame(3527290, "PEAK", {
      image: "https://example.com/capsule_231x87.jpg",
    });
    expect(stored.cover).toContain("/store_item_assets/");
    expect(stored.cover).toContain("library_600x900.jpg");
    const old = {
      ...stored,
      cover: "https://cdn.cloudflare.steamstatic.com/steam/apps/3527290/library_600x900.jpg",
      coverFallbacks: ["https://example.com/capsule_231x87.jpg"],
      art: { wide: "https://example.com/capsule_231x87.jpg", cover: stored.cover },
    };
    const fixed = withKnownArt(old);
    expect(fixed.cover).toBe(stored.cover);
    expect(fixed.art.wide).toContain("library_hero.jpg");
  });
});
