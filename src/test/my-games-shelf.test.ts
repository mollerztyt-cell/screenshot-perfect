import { describe, expect, test } from "bun:test";
import {
  chunkShelfRows,
  consoleBandColor,
  groupGamesByConsole,
  parseMyGamesView,
  shelfBoardWidth,
  spineBandTextColor,
  spinesPerShelf,
} from "@/lib/my-games-shelf";

describe("estante de Meus jogos", () => {
  test("estante é o padrão de quem não escolheu; escolha salva manda", () => {
    expect(parseMyGamesView("estante")).toBe("estante");
    expect(parseMyGamesView("capas")).toBe("capas");
    expect(parseMyGamesView(null)).toBe("estante");
    expect(parseMyGamesView("qualquer")).toBe("estante");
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

  test("tábua tem a largura dos jogos dela, mínimo de 320px", () => {
    expect(shelfBoardWidth(0)).toBe(320);
    expect(shelfBoardWidth(1)).toBe(320);
    expect(shelfBoardWidth(2)).toBe(320);
    expect(shelfBoardWidth(5)).toBe(5 * 56 + 4 * 10 + 16);
    expect(shelfBoardWidth(10)).toBe(10 * 56 + 9 * 10 + 16);
  });

  test("uma prateleira por console, primeiro o jogado mais recentemente", () => {
    const games = [
      { id: "re4", console: "PlayStation 2", lastPlayedAt: "2026-12-20T10:00:00Z" },
      { id: "zelda", console: "Nintendo Switch", lastPlayedAt: "2026-12-21T10:00:00Z" },
      { id: "warriors", console: "PS2", lastPlayedAt: "2026-12-19T10:00:00Z" },
      { id: "sonic", console: "MEGA DRIVE" },
    ];
    const shelves = groupGamesByConsole(games);
    expect(shelves.map((s) => s.label)).toEqual(["Switch", "PS2", "Mega Drive"]);
    // "PlayStation 2" e "PS2" são a mesma prateleira, na ordem recebida.
    expect(shelves[1].games.map((g) => g.id)).toEqual(["re4", "warriors"]);
    expect(shelves[1].lastPlayedAt).toBe("2026-12-20T10:00:00Z");
    expect(groupGamesByConsole([])).toEqual([]);
  });

  test("faixa da lombada: cor do console e texto legível", () => {
    expect(consoleBandColor("PS2")).toBe("#2f6fe0");
    expect(consoleBandColor("Switch")).toBe("#e60012");
    expect(consoleBandColor("Console Inventado")).toBe("#8b5cf6");
    expect(spineBandTextColor("#ffffff")).toBe("#111111");
    expect(spineBandTextColor("#f5c518")).toBe("#111111");
    expect(spineBandTextColor("#2f6fe0")).toBe("#ffffff");
    expect(spineBandTextColor("não é cor")).toBe("#ffffff");
  });
});
