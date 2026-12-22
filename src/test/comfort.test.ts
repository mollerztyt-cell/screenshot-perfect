import { beforeEach, describe, expect, it } from "vitest";
import {
  COMFORT_STORAGE_KEY,
  grantComfort,
  hasComfort,
  isComfortGraphicsPreset,
} from "@/lib/comfort";

// `bun test` roda sem DOM: monta um window mínimo quando não existe.
if (typeof window === "undefined") {
  const store = new Map<string, string>();
  const fake = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      clear: () => store.clear(),
    },
    location: { search: "" },
    history: {
      replaceState: (_s: unknown, _t: string, url: string) => {
        fake.location.search = url.includes("?") ? url.slice(url.indexOf("?")) : "";
      },
    },
    dispatchEvent: () => true,
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  Object.assign(globalThis, { window: fake, Event: class Event { constructor(public type: string) {} } });
}

describe("Vyron Comfort (compra simulada)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, "", "/");
  });

  it("sem compra não tem Comfort; compra simulada grava a flag", () => {
    expect(hasComfort()).toBe(false);
    grantComfort();
    expect(window.localStorage.getItem(COMFORT_STORAGE_KEY)).toBe("1");
    expect(hasComfort()).toBe(true);
  });

  it("?comfort=1 libera pra testar sem gravar", () => {
    window.history.replaceState(null, "", "/multiplayer?comfort=1");
    expect(hasComfort()).toBe(true);
    expect(window.localStorage.getItem(COMFORT_STORAGE_KEY)).toBeNull();
  });

  it("só o Baixo é livre; Médio, Alto, Ultra e Personalizado são travados", () => {
    expect(isComfortGraphicsPreset("baixo")).toBe(false);
    expect(isComfortGraphicsPreset("medio")).toBe(true);
    expect(isComfortGraphicsPreset("alto")).toBe(true);
    expect(isComfortGraphicsPreset("ultra")).toBe(true);
    expect(isComfortGraphicsPreset("personalizado")).toBe(true);
  });
});
