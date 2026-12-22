import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildDiagnosticsText,
  DEFAULT_SETTINGS,
  GAME_REQUESTS_STORAGE_KEY,
  getLastTab,
  getSettings,
  listGameRequests,
  recordLastTab,
  saveGameRequest,
  SETTINGS_STORAGE_KEY,
  updateSettings,
} from "@/lib/settings";

describe("Configurações (preferências locais)", () => {
  beforeEach(() => window.localStorage.clear());

  it("sem nada salvo usa os padrões", () => {
    expect(getSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it("alternar persiste no localStorage e relê igual", () => {
    updateSettings({ notifications: false, openLastTab: true });
    expect(JSON.parse(window.localStorage.getItem(SETTINGS_STORAGE_KEY)!)).toEqual({
      notifications: false,
      interfaceSounds: true,
      openLastTab: true,
      bigPictureIntro: true,
    });
    expect(getSettings()).toEqual({
      notifications: false,
      interfaceSounds: true,
      openLastTab: true,
      bigPictureIntro: true,
    });
  });

  it("intro do Big Picture desliga, persiste e inválido cai no padrão", () => {
    expect(getSettings().bigPictureIntro).toBe(true);
    updateSettings({ bigPictureIntro: false });
    expect(getSettings().bigPictureIntro).toBe(false);
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ bigPictureIntro: "nao" }));
    expect(getSettings().bigPictureIntro).toBe(true);
  });

  it("valor salvo inválido cai no padrão sem quebrar", () => {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ notifications: "sim" }));
    expect(getSettings().notifications).toBe(DEFAULT_SETTINGS.notifications);
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, "{quebrado");
    expect(getSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it("última aba só grava abas restauráveis", () => {
    recordLastTab("/configuracoes");
    expect(getLastTab()).toBeNull();
    recordLastTab("/emuladores");
    expect(getLastTab()).toBe("/emuladores");
    window.localStorage.setItem("vyron.lastTab", "/rota-que-nao-existe");
    expect(getLastTab()).toBeNull();
  });
});

describe("Suporte (pedir um jogo)", () => {
  beforeEach(() => window.localStorage.clear());

  it("salva o pedido com jogo, console e hora", () => {
    const saved = saveGameRequest("  Chrono Trigger  ", "SUPER NINTENDO");
    expect(saved?.game).toBe("Chrono Trigger");
    expect(saved?.console).toBe("SUPER NINTENDO");
    expect(listGameRequests()).toHaveLength(1);
    expect(JSON.parse(window.localStorage.getItem(GAME_REQUESTS_STORAGE_KEY)!)[0].game).toBe(
      "Chrono Trigger",
    );
  });

  it("nome vazio não salva; console vazio vira “Outro / não sei”", () => {
    expect(saveGameRequest("   ", "PS2")).toBeNull();
    expect(listGameRequests()).toHaveLength(0);
    expect(saveGameRequest("Jogo X", "")?.console).toBe("Outro / não sei");
  });

  it("pedido mais novo vem primeiro", () => {
    saveGameRequest("Primeiro", "PS2");
    saveGameRequest("Segundo", "PS5");
    expect(listGameRequests().map((r) => r.game)).toEqual(["Segundo", "Primeiro"]);
  });

  it("pedir o mesmo jogo/console de novo não duplica", () => {
    saveGameRequest("Chrono Trigger", "SUPER NINTENDO");
    saveGameRequest("Outro Jogo", "PS2");
    saveGameRequest("chrono trigger", "super nintendo");
    const requests = listGameRequests();
    expect(requests).toHaveLength(2);
    expect(requests[0]?.game).toBe("chrono trigger");
    // Mesmo jogo em outro console é outro pedido.
    saveGameRequest("Chrono Trigger", "PS1");
    expect(listGameRequests()).toHaveLength(3);
  });

  it("registro salvo inválido é ignorado, não quebra a lista", () => {
    window.localStorage.setItem(
      GAME_REQUESTS_STORAGE_KEY,
      JSON.stringify([
        { game: "Sem hora", console: "PS2" },
        { game: "  ", console: "PS2", requestedAt: "2026-12-22T00:00:00.000Z" },
        { game: "Válido", console: "PS2", requestedAt: "2026-12-22T00:00:00.000Z" },
        "lixo",
        null,
      ]),
    );
    expect(listGameRequests().map((r) => r.game)).toEqual(["Válido"]);
  });

  it("storage que não grava não finge sucesso", () => {
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("cheio");
    });
    try {
      expect(saveGameRequest("Jogo X", "PS2")).toBeNull();
      // updateSettings devolve o que está valendo, não o que tentou gravar.
      expect(updateSettings({ notifications: false }).notifications).toBe(true);
    } finally {
      spy.mockRestore();
    }
    expect(listGameRequests()).toHaveLength(0);
    expect(getSettings().notifications).toBe(true);
  });
});

describe("Suporte (diagnóstico copiável)", () => {
  it("monta o texto só com o que o navegador expõe", () => {
    const text = buildDiagnosticsText({
      userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140",
      language: "pt-BR",
      screenWidth: 1920,
      screenHeight: 1080,
      devicePixelRatio: 1,
      hardwareConcurrency: 8,
      deviceMemoryGb: 8,
      touchPoints: 0,
      online: true,
      comfortActive: false,
    });
    expect(text).toContain("Vyron Launcher");
    expect(text).toContain("Comfort: inativo");
    expect(text).toContain("1920×1080");
    expect(text).toContain("Núcleos de CPU (navegador): 8");
    expect(text).toContain("Memória aproximada (navegador): 8 GB");
    expect(text).not.toMatch(/RTX|GeForce|disco livre/i);
  });

  it("omite memória/núcleos quando o navegador não expõe", () => {
    const text = buildDiagnosticsText({
      userAgent: "Mozilla/5.0 (Macintosh) Safari/605",
      language: "pt-BR",
      screenWidth: 1512,
      screenHeight: 982,
      devicePixelRatio: 2,
      touchPoints: 0,
      online: false,
      comfortActive: true,
    });
    expect(text).toContain("Comfort: ativo");
    expect(text).toContain("Conexão: offline");
    expect(text).not.toContain("Memória aproximada");
    expect(text).not.toContain("Núcleos de CPU");
  });
});
