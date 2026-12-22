import { describe, expect, test } from "bun:test";
import { chunkShelfRows, parseMyGamesView, spinesPerShelf } from "@/lib/my-games-shelf";

describe("estante de Meus jogos", () => {
  test("vista salva só aceita capas/estante", () => {
    expect(parseMyGamesView("estante")).toBe("estante");
    expect(parseMyGamesView("capas")).toBe("capas");
    expect(parseMyGamesView(null)).toBe("capas");
    expect(parseMyGamesView("qualquer")).toBe("capas");
  });

  test("lombadas por prateleira pela largura", () => {
    expect(spinesPerShelf(0)).toBe(1);
    expect(spinesPerShelf(56)).toBe(1);
    expect(spinesPerShelf(56 * 4 + 10 * 3)).toBe(4);
    expect(spinesPerShelf(1600)).toBe(24);
  });

  test("prateleiras mantêm a ordem e não perdem jogo", () => {
    const games = ["a", "b", "c", "d", "e"];
    expect(chunkShelfRows(games, 2)).toEqual([["a", "b"], ["c", "d"], ["e"]]);
    expect(chunkShelfRows(games, 99)).toEqual([games]);
    expect(chunkShelfRows([], 4)).toEqual([]);
    expect(chunkShelfRows(games, 0)).toEqual([["a"], ["b"], ["c"], ["d"], ["e"]]);
  });
});
