import { describe, expect, it } from "vitest";
import {
  parseOwnedGames,
  parseSteamIdInput,
  parseStoreDetails,
  parseStoreSearch,
} from "@/lib/steam-api";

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
      },
      { app: 730, title: "Counter-Strike 2", price: "", image: "" },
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
      { app: 447040, title: "Watch_Dogs® 2", price: "", image: "https://example.com/wd2.jpg" },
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
    ).toEqual([{ app: 730, title: "Counter-Strike 2", minutes: 600, lastPlayed: 10 }]);
    expect(parseOwnedGames({ response: {} })).toBeNull();
  });
});
