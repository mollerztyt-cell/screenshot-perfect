import { describe, expect, test } from "bun:test";
import { consoleLibraries, consoles } from "@/lib/data";
import {
  CONSOLE_ERAS,
  consoleMatchesSearch,
  eraVisibleItems,
  groupConsolesByEra,
  isHeartConsole,
} from "@/lib/console-timeline";

describe("seções de consoles por época", () => {
  test("divisão e ordem exatas, 84 no total, sem sumir nem repetir", () => {
    const groups = groupConsolesByEra(consoles);
    expect(groups.map((g) => g.label)).toEqual([
      "De 2010 pra cá",
      "Anos 2000",
      "Anos 90",
      "Anos 70 e 80",
      "Arcade",
    ]);
    expect(groups.map((g) => g.items.length)).toEqual([8, 13, 28, 26, 9]);
    const names = groups.flatMap((g) => g.items.map((c) => c.name));
    expect(names.length).toBe(84);
    expect(names.length).toBe(consoles.length);
    expect(new Set(names).size).toBe(84);
    expect(new Set(names)).toEqual(new Set(consoles.map((c) => c.name)));
    // Ordem dentro de cada seção é a da lista definida.
    for (const era of CONSOLE_ERAS) {
      const group = groups.find((g) => g.id === era.id);
      expect(group?.items.map((c) => c.name)).toEqual([...era.names]);
    }
    expect(groups[0]?.items.map((c) => c.name)).toEqual([
      "SWITCH 2",
      "SWITCH",
      "PS5",
      "XBOX SERIES",
      "PS4",
      "XBOX ONE",
      "Wii U",
      "3DS",
    ]);
    expect(groups[4]?.items.map((c) => c.name)).toEqual([
      "MAME",
      "NEO GEO",
      "CPS I",
      "CPS II",
      "CPS III",
      "FINALBURN NEO",
      "NAOMI 2",
      "ATOMISWAVE",
      "LIGHT GUN",
    ]);
  });

  test("seção com mais de 14 mostra 12 e o resto abre no botão", () => {
    const groups = groupConsolesByEra(consoles);
    const anos90 = groups[2]!;
    expect(eraVisibleItems(anos90.items, false).length).toBe(12);
    expect(eraVisibleItems(anos90.items, true).length).toBe(28);
    const anos2000 = groups[1]!;
    expect(eraVisibleItems(anos2000.items, false).length).toBe(13);
  });

  test("busca acha console pelo nome completo", () => {
    expect(consoleMatchesSearch("PS5", consoleLibraries["PS5"]?.title, "PlayStation 5")).toBe(
      true,
    );
    expect(
      consoleMatchesSearch("SWITCH", consoleLibraries["SWITCH"]?.title, "Nintendo Switch"),
    ).toBe(true);
    expect(consoleMatchesSearch("PS5", "PlayStation 5", "ps5")).toBe(true);
    expect(consoleMatchesSearch("Pokémon mini", "Pokémon mini", "pokemon")).toBe(true);
    expect(consoleMatchesSearch("PS5", "PlayStation 5", "xbox")).toBe(false);
  });

  test("console do coração casa sem caixa alta", () => {
    expect(isHeartConsole("PS2", "ps2")).toBe(true);
    expect(isHeartConsole("PS2", "")).toBe(false);
    expect(isHeartConsole("PS2", "PS3")).toBe(false);
  });
});
