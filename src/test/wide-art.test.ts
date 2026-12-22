import { describe, expect, test } from "bun:test";
import { consoleLibraries } from "@/lib/data";

describe("arte larga RAWG nos catálogos principais", () => {
  test("PS5/Switch/PS2: maioria com wideArt media.rawg.io", async () => {
    for (const name of ["PS5", "SWITCH", "PS2", "PS4"]) {
      const games = await consoleLibraries[name]!.load(); await new Promise((r) => setTimeout(r, 100));
      const withArt = games.filter((g) => g.wideArt?.startsWith("https://media.rawg.io/media/"));
      expect(withArt.length / games.length).toBeGreaterThan(0.9);
    }
  });
});
