import { describe, expect, it } from "vitest";
import {
  customGraphicsOptions,
  emulators,
  graphicsAltoValues,
  graphicsCustomOptions,
  graphicsPresetValue,
  pcsx2PresetValues,
  sanitizeCustomGraphics,
  validatedCustomValue,
  type Emulator,
} from "@/lib/emulators";

const byId = (id: string): Emulator => {
  const emulator = emulators.find((e) => e.id === id);
  if (!emulator) throw new Error(`emulador ${id} não encontrado`);
  return emulator;
};

const setting = (emulator: Emulator, label: string) => {
  const found = emulator.settings?.find((s) => s.label === label);
  if (!found) throw new Error(`item ${label} não encontrado em ${emulator.id}`);
  return found;
};

describe("opções do Personalizado de Gráficos (inspecionadas no Arena)", () => {
  it("cobre todos os itens dos emuladores inspecionados, sem item a mais", () => {
    for (const [id, table] of Object.entries(graphicsCustomOptions)) {
      const labels = (byId(id).settings ?? []).map((s) => s.label);
      expect(Object.keys(table).sort(), id).toEqual([...labels].sort());
    }
  });

  it("valor-base e valor do Alto sempre existem nas opções do item", () => {
    for (const id of Object.keys(graphicsCustomOptions)) {
      const emulator = byId(id);
      for (const s of emulator.settings ?? []) {
        const options = customGraphicsOptions(emulator, s);
        if (!options) {
          // Item fixo: o Alto não muda o valor exibido.
          expect(graphicsPresetValue(emulator, "alto", s), `${id}/${s.label}`).toBe(s.value);
          continue;
        }
        expect(options, `${id}/${s.label} base`).toContain(s.value);
        expect(options, `${id}/${s.label} alto`).toContain(
          graphicsPresetValue(emulator, "alto", s),
        );
      }
    }
  });

  it("opções exatas onde a derivação genérica errava", () => {
    const options = (id: string, label: string) =>
      customGraphicsOptions(byId(id), setting(byId(id), label));
    // Sem 8× no Dolphin e no Ryujinx; sem 2× no PCSX2/PPSSPP/RPCS3/RetroArch.
    expect(options("dolphin", "Filtro anisotrópico")).toEqual(["Desligado", "2×", "4×", "16×"]);
    expect(options("ryujinx", "Filtro anisotrópico")).toEqual(["Automático", "4×", "16×"]);
    expect(options("pcsx2", "Filtro anisotrópico")).toEqual(["Desligado", "4×", "8×", "16×"]);
    // PCSX2 só até 4×; DuckStation sem 4×; PPSSPP com 6×.
    expect(options("pcsx2", "Resolução interna")).toEqual([
      "1× · 448p",
      "2× · 896p",
      "3× · 1344p",
      "4× · 1792p",
    ]);
    expect(options("duckstation", "Resolução interna")).not.toContain("4× · 960p");
    expect(options("ppsspp", "Resolução interna")).toContain("6× · 1632p");
    // Itens fixos não ganham dropdown.
    expect(options("sudachi", "Filtro de escala")).toBeNull();
    expect(options("retroarch", "Pixel inteiro nos 2D")).toBeNull();
    expect(options("pcsx2", "FXAA")).toBeNull();
    expect(options("azahar", "Filtro de textura")).toBeNull();
  });

  it("Eden, Ryujinx e Sudachi têm itens próprios, não compartilhados", () => {
    const eden = byId("eden");
    const ryujinx = byId("ryujinx");
    const sudachi = byId("sudachi");
    expect(eden.settings).not.toBe(ryujinx.settings);
    expect(ryujinx.settings).not.toBe(sudachi.settings);
    expect(setting(eden, "Filtro anisotrópico").value).toBe("Padrão");
    expect(setting(ryujinx, "Filtro anisotrópico").value).toBe("Automático");
    expect(customGraphicsOptions(eden, setting(eden, "Resolução"))).toEqual([
      "1× · 720p",
      "1,25× · 900p",
      "1,5× · 1080p",
    ]);
    expect(customGraphicsOptions(ryujinx, setting(ryujinx, "Anti-aliasing"))).toEqual([
      "Desligado",
      "SMAA baixo",
      "SMAA alto",
    ]);
  });

  it("Alto mostra os valores inspecionados", () => {
    const alto = (id: string, label: string) =>
      graphicsPresetValue(byId(id), "alto", setting(byId(id), label));
    expect(alto("cemu", "Resolução")).toBe("1440p");
    expect(alto("azahar", "Resolução interna")).toBe("3× · 720p");
    expect(alto("dolphin", "Resolução interna")).toBe("3× · 1080p");
    expect(alto("duckstation", "Resolução interna")).toBe("5× · 1200p");
    expect(alto("ppsspp", "Resolução interna")).toBe("4× · 1088p");
    expect(alto("retroarch", "Nintendo DS")).toBe("4×");
    expect(alto("rpcs3", "Resolução")).toBe("150% · 1080p");
    expect(alto("eden", "Anti-aliasing")).toBe("SMAA");
    expect(alto("ryujinx", "Anti-aliasing")).toBe("SMAA baixo");
    expect(alto("sudachi", "Resolução")).toBe("1,5× · 1080p");
    expect(alto("xemu", "Resolução interna")).toBe("3× · 1440p");
    expect(alto("xenia", "Resolução")).toBe("1440p");
    // Toda entrada da tabela do Alto corresponde a um item real.
    for (const [id, values] of Object.entries(graphicsAltoValues)) {
      for (const label of Object.keys(values)) setting(byId(id), label);
    }
  });

  it("PCSX2 usa × consistente e todo valor de nível existe nas opções", () => {
    const pcsx2 = byId("pcsx2");
    for (const [level, values] of Object.entries(pcsx2PresetValues)) {
      for (const [label, value] of Object.entries(values)) {
        expect(value, `${level}/${label}`).not.toMatch(/\dx/);
        expect(customGraphicsOptions(pcsx2, setting(pcsx2, label)), `${level}/${label}`).toContain(
          value,
        );
        expect(graphicsPresetValue(pcsx2, level, setting(pcsx2, label))).toBe(value);
      }
    }
    // Baixo sem 2× (opção que o dropdown do Arena não oferece).
    expect(pcsx2PresetValues["baixo"]?.["Filtro anisotrópico"]).toBe("Desligado");
  });

  it("valor salvo antigo fora das opções cai pro Alto/base, sem quebrar", () => {
    const pcsx2 = byId("pcsx2");
    const aniso = setting(pcsx2, "Filtro anisotrópico");
    // Salvo pela derivação genérica antiga ("2x"/"2×" não são opções do PCSX2).
    expect(validatedCustomValue(pcsx2, aniso, "2x")).toBe("8×");
    expect(validatedCustomValue(pcsx2, aniso, "2×", "baixo")).toBe("Desligado");
    expect(validatedCustomValue(pcsx2, aniso, "16×")).toBe("16×");
    const res = setting(pcsx2, "Resolução interna");
    expect(validatedCustomValue(pcsx2, res, "6x · 2688p")).toBe("3× · 1344p");
    // Item fixo ignora valor salvo.
    const fxaa = setting(pcsx2, "FXAA");
    expect(validatedCustomValue(pcsx2, fxaa, "Ligado")).toBe("Desligado");
    // Sanitize descarta item desconhecido e corrige valor inválido.
    expect(
      sanitizeCustomGraphics(pcsx2, {
        "Filtro anisotrópico": "2×",
        "Item que não existe": "Ligado",
        "Patches de widescreen": "Desligado",
      }),
    ).toEqual({ "Filtro anisotrópico": "8×", "Patches de widescreen": "Desligado" });
  });

  it("emuladores fora da tabela mantêm Ligado/Desligado e o resto fixo", () => {
    const mesen = byId("mesen");
    expect(customGraphicsOptions(mesen, setting(mesen, "Pixel inteiro"))).toEqual([
      "Ligado",
      "Desligado",
    ]);
    expect(customGraphicsOptions(mesen, setting(mesen, "Filtro de vídeo"))).toBeNull();
    expect(byId("eglantine").settings).toBeNull();
  });
});
