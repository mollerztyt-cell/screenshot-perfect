import { describe, expect, test } from "bun:test";
import { consoles } from "@/lib/data";
import {
  consoleDecadeId,
  groupConsolesByDecade,
  isHeartConsole,
} from "@/lib/console-timeline";

describe("linha do tempo dos consoles", () => {
  test("década pelo ano de lançamento", () => {
    expect(consoleDecadeId("ATARI 2600")).toBe("anos-70");
    expect(consoleDecadeId("NES")).toBe("anos-80");
    expect(consoleDecadeId("PlayStation")).toBe("anos-90");
    expect(consoleDecadeId("PS2")).toBe("anos-2000");
    expect(consoleDecadeId("SWITCH")).toBe("anos-2010");
    expect(consoleDecadeId("SWITCH 2")).toBe("hoje");
    expect(consoleDecadeId("PS5")).toBe("hoje");
  });

  test("coletânea sem ano único fica em Outros", () => {
    expect(consoleDecadeId("MAME")).toBe("outros");
    expect(consoleDecadeId("FINALBURN NEO")).toBe("outros");
    expect(consoleDecadeId("LIGHT GUN")).toBe("outros");
    expect(consoleDecadeId("CONSOLE QUE NAO EXISTE")).toBe("outros");
  });

  test("todos os consoles entram, um por vez, em ordem de época", () => {
    const groups = groupConsolesByDecade(consoles);
    expect(groups.map((g) => g.id)).toEqual([
      "anos-70",
      "anos-80",
      "anos-90",
      "anos-2000",
      "anos-2010",
      "hoje",
      "outros",
    ]);
    const total = groups.reduce((sum, g) => sum + g.items.length, 0);
    expect(total).toBe(consoles.length);
    const names = groups.flatMap((g) => g.items.map((c) => c.name));
    expect(new Set(names).size).toBe(consoles.length);
  });

  test("console do coração vem primeiro na década dele", () => {
    const groups = groupConsolesByDecade(consoles, "PS2");
    const anos2000 = groups.find((g) => g.id === "anos-2000");
    expect(anos2000?.items[0]?.name).toBe("PS2");
    expect(isHeartConsole("PS2", "ps2")).toBe(true);
    expect(isHeartConsole("PS2", "")).toBe(false);
  });

  test("busca esconde década vazia", () => {
    const filtered = consoles.filter((c) => c.name.toLowerCase().includes("atari"));
    const groups = groupConsolesByDecade(filtered);
    expect(groups.every((g) => g.items.length > 0)).toBe(true);
    expect(groups.map((g) => g.id)).toEqual(["anos-70", "anos-80"]);
  });
});
