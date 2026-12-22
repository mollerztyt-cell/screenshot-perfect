import { describe, expect, it } from "vitest";
import { mkCatalog, type CatalogTier } from "@/lib/catalog-shared";

// Regressão: o hash é uint32, mas `>>` o reinterpreta como int32.
// Com `>>`, metade dos jogos (hash >= 2^31) ganhava resto negativo:
// sizeGb negativo/zerado (~12,5 mil jogos) e spec parcial com
// gpu/ram undefined (~12,8 mil). O gerador usa `>>>` (sem sinal).
const tiers: CatalogTier[] = [
  "gen9", "gen8", "gen7", "gen6", "gen5", "handheld", "retro16", "retro8", "arcade",
];

describe("mkCatalog sizeGb/spec", () => {
  it("nunca gera tamanho <= 0 nem spec parcial, em nenhum tier", () => {
    for (const tier of tiers) {
      const rows: [string, string][] = Array.from({ length: 3000 }, (_, i) => [
        `Jogo de Teste ${i} — Edição ${i * 7}`,
        "capa.jpg",
      ]);
      for (const game of mkCatalog(rows, "Console Teste", tier, true)) {
        expect(game.sizeGb).toBeGreaterThan(0);
        expect(game.spec?.cpu).toBeTruthy();
        expect(game.spec?.gpu).toBeTruthy();
        expect(game.spec?.ram).toBeTruthy();
      }
    }
  });

  it("é determinístico: mesmo jogo, mesmo tamanho e spec entre cargas", () => {
    const rows: [string, string][] = [["Super Mario World", "capa.jpg"], ["Tetris", "capa.jpg"]];
    const a = mkCatalog(rows, "PlayStation 5", "gen9", true);
    const b = mkCatalog(rows, "PlayStation 5", "gen9", true);
    expect(a.map((g) => [g.sizeGb, g.spec])).toEqual(b.map((g) => [g.sizeGb, g.spec]));
  });

  it("corrige jogo de hash alto sem mudar o de hash baixo (valores fixados)", () => {
    // Hash >= 2^31: antes sizeGb negativo e gpu/ram undefined.
    const [alto] = mkCatalog([["Super Mario World", "capa.jpg"]], "PlayStation 5", "gen9", true);
    expect(alto.sizeGb).toBe(34.46);
    expect(alto.spec).toEqual({
      cpu: "Intel Core i5-13600K (14 núcleos)",
      gpu: "AMD Radeon RX 6800 XT (16 GB)",
      ram: "16 GB DDR5",
    });
    // Hash < 2^31: já estava certo e continua idêntico ao valor antigo.
    const [baixo] = mkCatalog([["Chrono Trigger", "capa.jpg"]], "PlayStation 5", "gen9", true);
    expect(baixo.sizeGb).toBe(54.62);
    expect(baixo.spec?.gpu).toBeTruthy();
    expect(baixo.spec?.ram).toBeTruthy();
  });
});
