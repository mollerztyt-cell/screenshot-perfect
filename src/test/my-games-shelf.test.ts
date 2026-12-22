import { describe, expect, test } from "bun:test";
import {
  boxesPerShelf,
  chunkShelfRows,
  consoleColor,
  fullConsoleName,
  GAME_BOX_GAP,
  GAME_BOX_WIDTH,
  groupGamesByConsole,
} from "@/lib/my-games-shelf";

describe("prateleiras de Meus jogos", () => {
  test("caixas por prateleira pela largura (228px + 46px de respiro)", () => {
    expect(boxesPerShelf(0)).toBe(1);
    expect(boxesPerShelf(GAME_BOX_WIDTH)).toBe(1);
    // 1366x768 com a barra lateral: 2 jogos + baixando + adicionar.
    expect(boxesPerShelf(1067)).toBe(4);
    // 1920x1080 com a barra lateral.
    expect(boxesPerShelf(1621)).toBe(6);
    expect(boxesPerShelf(4 * GAME_BOX_WIDTH + 3 * GAME_BOX_GAP + 16)).toBe(4);
  });

  test("prateleiras mantêm a ordem e não perdem jogo", () => {
    const games = ["a", "b", "c", "d", "e"];
    expect(chunkShelfRows(games, 2)).toEqual([["a", "b"], ["c", "d"], ["e"]]);
    expect(chunkShelfRows(games, 99)).toEqual([games]);
    expect(chunkShelfRows([], 4)).toEqual([]);
    expect(chunkShelfRows(games, 0)).toEqual([["a"], ["b"], ["c"], ["d"], ["e"]]);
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

  test("título da prateleira usa o nome completo do console", () => {
    expect(fullConsoleName("PS2")).toBe("PlayStation 2");
    expect(fullConsoleName("PlayStation 2")).toBe("PlayStation 2");
    expect(fullConsoleName("Nintendo Switch")).toBe("Nintendo Switch");
    expect(fullConsoleName("SWITCH 2")).toBe("Nintendo Switch 2");
    expect(fullConsoleName("MEGA DRIVE")).toBe("Mega Drive");
    const shelves = groupGamesByConsole([{ id: "gow", console: "PS2" }]);
    expect(shelves[0].name).toBe("PlayStation 2");
  });

  test("cor do console pra bolinha e pra lombada fina", () => {
    expect(consoleColor("PS2")).toBe("#2f6fe0");
    expect(consoleColor("Switch")).toBe("#e60012");
    expect(consoleColor("Console Inventado")).toBe("#8b5cf6");
  });
});
