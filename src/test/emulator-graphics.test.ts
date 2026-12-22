import { describe, expect, it } from "vitest";
import {
  customGraphicsFromLevel,
  customGraphicsOptions,
  emulators,
  graphicsCustomOptions,
  graphicsPresetValue,
  graphicsPresetValues,
  sanitizeCustomGraphics,
  validatedCustomValue,
  validatedEmulatorChoice,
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
    expect(alto("cemu", "Resolução")).toBe("1080p");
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
    // Toda entrada da tabela por nível corresponde a um item real.
    for (const [id, levels] of Object.entries(graphicsPresetValues)) {
      for (const values of Object.values(levels)) {
        for (const label of Object.keys(values ?? {})) setting(byId(id), label);
      }
    }
  });

  it("valores por nível inspecionados, emulador a emulador", () => {
    const at = (id: string, level: string, label: string) =>
      graphicsPresetValue(byId(id), level, setting(byId(id), label));
    const levels = ["baixo", "medio", "alto", "ultra"];
    const seq = (id: string, label: string) => levels.map((l) => at(id, l, label));

    expect(seq("cemu", "Resolução")).toEqual(["Nativa · 720p", "1080p", "1080p", "1440p"]);
    expect(seq("cemu", "Filtro de escala")).toEqual(["Bicúbico", "Bicúbico", "Bicúbico", "Bicúbico"]);
    expect(seq("azahar", "Resolução interna")).toEqual([
      "1× · 240p",
      "2× · 480p",
      "3× · 720p",
      "4× · 960p",
    ]);
    expect(seq("dolphin", "Resolução interna")).toEqual([
      "1× · 528p",
      "2× · 720p",
      "3× · 1080p",
      "4× · 1440p",
    ]);
    expect(seq("dolphin", "Anti-aliasing (MSAA)")).toEqual(["Desligado", "Desligado", "2×", "4×"]);
    expect(seq("dolphin", "Filtro anisotrópico")).toEqual(["2×", "4×", "16×", "16×"]);
    expect(seq("duckstation", "Resolução interna")).toEqual([
      "2× · 480p",
      "3× · 720p",
      "5× · 1200p",
      "6× · 1440p",
    ]);
    expect(seq("duckstation", "Anti-aliasing (MSAA)")).toEqual([
      "Desligado",
      "Desligado",
      "2×",
      "4×",
    ]);
    expect(seq("pcsx2", "Resolução interna")).toEqual([
      "1× · 448p",
      "2× · 896p",
      "3× · 1344p",
      "4× · 1792p",
    ]);
    expect(seq("pcsx2", "Filtro anisotrópico")).toEqual(["4×", "8×", "16×", "16×"]);
    // CAS só no Ultra.
    expect(seq("pcsx2", "Nitidez (AMD CAS)")).toEqual([
      "Desligado",
      "Desligado",
      "Desligado",
      "Ligado",
    ]);
    expect(seq("ppsspp", "Resolução interna")).toEqual([
      "2× · 544p",
      "3× · 816p",
      "4× · 1088p",
      "6× · 1632p",
    ]);
    expect(seq("ppsspp", "Filtro anisotrópico")).toEqual(["4×", "8×", "16×", "16×"]);
    expect(seq("ppsspp", "Texturas de alta resolução")).toEqual([
      "Desligado",
      "Ligado",
      "Ligado",
      "Ligado",
    ]);
    expect(seq("retroarch", "Nintendo 64")).toEqual(["480p", "960p", "1440p", "1440p"]);
    expect(seq("retroarch", "Dreamcast e Naomi")).toEqual(["480p", "960p", "1440p", "1920p"]);
    expect(seq("retroarch", "Nintendo DS")).toEqual(["2×", "3×", "4×", "5×"]);
    expect(seq("retroarch", "Filtro anisotrópico (Dreamcast)")).toEqual(["4×", "8×", "16×", "16×"]);
    expect(seq("retroarch", "3DO em alta resolução")).toEqual([
      "Desligado",
      "Ligado",
      "Ligado",
      "Ligado",
    ]);
    expect(seq("rpcs3", "Resolução")).toEqual([
      "100% · 720p",
      "125% · 900p",
      "150% · 1080p",
      "200% · 1440p",
    ]);
    expect(seq("rpcs3", "Filtro anisotrópico")).toEqual(["4×", "8×", "16×", "16×"]);
    expect(seq("rpcs3", "Escala de saída")).toEqual(["Bilinear", "AMD FSR", "AMD FSR", "AMD FSR"]);
    expect(seq("eden", "Resolução")).toEqual([
      "1× · 720p",
      "1,25× · 900p",
      "1,5× · 1080p",
      "1,5× · 1080p",
    ]);
    expect(seq("eden", "Anti-aliasing")).toEqual(["Desligado", "FXAA", "SMAA", "SMAA"]);
    expect(seq("ryujinx", "Resolução")).toEqual([
      "1× · 720p",
      "1× · 720p",
      "2× · 1440p",
      "2× · 1440p",
    ]);
    expect(seq("ryujinx", "Anti-aliasing")).toEqual([
      "Desligado",
      "SMAA baixo",
      "SMAA baixo",
      "SMAA alto",
    ]);
    expect(seq("sudachi", "Resolução")).toEqual([
      "1× · 720p",
      "1,5× · 1080p",
      "1,5× · 1080p",
      "2× · 1440p",
    ]);
    // Anisotrópico/escala do Eden, Ryujinx e Sudachi inspecionados nível a nível.
    expect(seq("eden", "Filtro anisotrópico")).toEqual(["4×", "8×", "16×", "16×"]);
    expect(seq("eden", "Filtro de escala")).toEqual(["Bilinear", "Nítido", "Nítido", "Nítido"]);
    expect(seq("ryujinx", "Filtro anisotrópico")).toEqual(["4×", "16×", "16×", "16×"]);
    expect(seq("ryujinx", "Filtro de escala")).toEqual(["Bilinear", "Área", "Área", "Área"]);
    expect(seq("sudachi", "Anti-aliasing")).toEqual(["Desligado", "FXAA", "SMAA", "SMAA"]);
    expect(seq("sudachi", "Filtro anisotrópico")).toEqual(["4×", "8×", "16×", "16×"]);
    expect(seq("xemu", "Resolução interna")).toEqual([
      "1× · 480p",
      "2× · 960p",
      "3× · 1440p",
      "4× · 1920p",
    ]);
    expect(seq("xenia", "Resolução")).toEqual(["720p", "720p", "1440p", "1440p"]);

    // Todo valor de nível existe nas opções do Personalizado (ou é item fixo
    // sem mudança), e nenhum usa "x" no lugar de "×".
    for (const [id, byLevel] of Object.entries(graphicsPresetValues)) {
      const emulator = byId(id);
      for (const [level, values] of Object.entries(byLevel)) {
        for (const [label, value] of Object.entries(values ?? {})) {
          expect(value, `${id}/${level}/${label}`).not.toMatch(/\dx/);
          const options = customGraphicsOptions(emulator, setting(emulator, label));
          if (options) {
            expect(options, `${id}/${level}/${label}`).toContain(value);
          } else {
            expect(value, `${id}/${level}/${label} fixo`).toBe(setting(emulator, label).value);
          }
          expect(at(id, level, label)).toBe(value);
        }
      }
    }
  });

  it("Personalizado começa igual ao nível anterior", () => {
    const pcsx2 = byId("pcsx2");
    const fromMedio = customGraphicsFromLevel(pcsx2, "medio");
    expect(fromMedio["Resolução interna"]).toBe("2× · 896p");
    expect(fromMedio["Filtro anisotrópico"]).toBe("8×");
    expect(fromMedio["Nitidez (AMD CAS)"]).toBe("Desligado");
    const fromUltra = customGraphicsFromLevel(byId("dolphin"), "ultra");
    expect(fromUltra["Resolução interna"]).toBe("4× · 1440p");
    expect(fromUltra["Anti-aliasing (MSAA)"]).toBe("4×");
    // Item fixo entra com o valor-base.
    expect(fromMedio["FXAA"]).toBe("Desligado");
    // Emulador sem tabela de níveis: cópia do valor-base.
    expect(customGraphicsFromLevel(byId("mesen"), "alto")["Pixel inteiro"]).toBe("Ligado");
    expect(customGraphicsFromLevel(byId("eglantine"), "alto")).toEqual({});
  });

  it("valor salvo antigo fora das opções cai pro Alto/base, sem quebrar", () => {
    const pcsx2 = byId("pcsx2");
    const aniso = setting(pcsx2, "Filtro anisotrópico");
    // Salvo pela derivação genérica antiga ("2x"/"2×" não são opções do PCSX2).
    expect(validatedCustomValue(pcsx2, aniso, "2x")).toBe("16×");
    expect(validatedCustomValue(pcsx2, aniso, "2×", "baixo")).toBe("4×");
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
    ).toEqual({ "Filtro anisotrópico": "16×", "Patches de widescreen": "Desligado" });
  });

  it("Filtro de TV do RetroArch: opções, descrições e padrão TV de tubo", () => {
    const retroarch = byId("retroarch");
    expect(retroarch.choice?.label).toBe("Filtro de TV");
    expect(retroarch.choice?.options).toEqual([
      "TV de tubo",
      "Tubo curvo",
      "Linhas leves",
      "Sem filtro",
    ]);
    expect(retroarch.choice?.descriptions).toEqual({
      "TV de tubo": "Linhas e brilho de TV dos anos 90. O mais bonito.",
      "Tubo curvo": "Tela curva com linhas suaves. Pesa pouco.",
      "Linhas leves": "Só as linhas de varredura. Pra PC mais simples.",
      "Sem filtro": "A imagem limpa, pixel por pixel.",
    });
    // Padrão sem nada salvo e valor salvo inválido caem em TV de tubo;
    // escolha salva válida é respeitada (independente do nível de Gráficos).
    expect(validatedEmulatorChoice(retroarch, undefined)).toBe("TV de tubo");
    expect(validatedEmulatorChoice(retroarch, "Sem filtro")).toBe("Sem filtro");
    expect(validatedEmulatorChoice(retroarch, "CRT")).toBe("TV de tubo");
    expect(validatedEmulatorChoice(retroarch, 2)).toBe("TV de tubo");
    // Renderizador do Ryujinx segue o mesmo padrão; sem choice, vazio.
    expect(validatedEmulatorChoice(byId("ryujinx"), "OpenGL")).toBe("OpenGL");
    expect(validatedEmulatorChoice(byId("ryujinx"), undefined)).toBe("Vulkan");
    expect(validatedEmulatorChoice(byId("pcsx2"), "TV de tubo")).toBe("");
  });

  it("RetroArch abre 69 consoles, todos com logo (nenhum só com nome)", () => {
    const retroarch = byId("retroarch");
    expect(retroarch.totalConsoles).toBe(69);
    expect(retroarch.consoles).toHaveLength(69);
    expect(new Set(retroarch.consoles.map((c) => c.id)).size).toBe(69);
    expect(new Set(retroarch.consoles.map((c) => c.name)).size).toBe(69);
    // Os 12 primeiros usam o logo do manifest; o restante, o logo local.
    for (const c of retroarch.consoles.slice(12)) {
      expect(c.src, c.name).toMatch(/^\/images\/console-logos\/.+\.(png|svg)$/);
    }
    expect(retroarch.consoles.slice(12, 27).map((c) => c.name)).toEqual([
      "Mega-CD",
      "32X",
      "SG-1000",
      "MAME",
      "FinalBurn Neo",
      "CPS I",
      "CPS II",
      "CPS III",
      "Neo Geo",
      "Neo Geo CD",
      "NeoGeo Pocket",
      "NeoGeo Pocket Color",
      "Atomiswave",
      "Light Gun",
      "Atari 2600",
    ]);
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
