import { beforeEach, describe, expect, it } from "vitest";
import {
  fallbackIdentity,
  getProfileIdentity,
  greetingForHour,
  initialFromName,
  notifyProfileChanged,
  parseProfileIdentity,
  saveProfileConsole,
  PROFILE_STORAGE_KEY,
} from "@/lib/profile";

// `bun test` roda sem DOM: monta um window mínimo quando não existe.
if (typeof window === "undefined") {
  const store = new Map<string, string>();
  const listeners = new Map<string, Set<() => void>>();
  const fake = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
      clear: () => store.clear(),
    },
    dispatchEvent: (event: { type: string }) => {
      listeners.get(event.type)?.forEach((fn) => fn());
      return true;
    },
    addEventListener: (type: string, fn: () => void) => {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(fn);
    },
    removeEventListener: (type: string, fn: () => void) => {
      listeners.get(type)?.delete(fn);
    },
  };
  Object.assign(globalThis, {
    window: fake,
    Event: class Event {
      constructor(public type: string) {}
    },
  });
}

describe("identidade do Perfil (vyron-profile)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("sem nada salvo cai no usuário padrão gbzin#8466", () => {
    expect(parseProfileIdentity(null)).toEqual(fallbackIdentity);
    expect(getProfileIdentity()).toEqual({
      name: "gbzin",
      tag: "8466",
      initial: "G",
      avatar: "",
      console: "",
    });
  });

  it("JSON quebrado, nome vazio ou tipos errados também caem no padrão", () => {
    expect(parseProfileIdentity("{quebrado")).toEqual(fallbackIdentity);
    expect(parseProfileIdentity(JSON.stringify({ name: "   ", avatar: "" }))).toEqual(
      fallbackIdentity,
    );
    expect(parseProfileIdentity(JSON.stringify({ name: 42, avatar: null }))).toEqual(
      fallbackIdentity,
    );
  });

  it("nome e avatar salvos viram a identidade, com inicial derivada", () => {
    const identity = parseProfileIdentity(
      JSON.stringify({ name: "  junior  ", avatar: "data:image/png;base64,abc" }),
    );
    expect(identity).toEqual({
      name: "junior",
      tag: "8466",
      initial: "J",
      avatar: "data:image/png;base64,abc",
      console: "",
    });
  });

  it("só avatar salvo mantém o nome padrão; só nome mantém avatar vazio", () => {
    expect(parseProfileIdentity(JSON.stringify({ avatar: "data:x" })).name).toBe("gbzin");
    expect(parseProfileIdentity(JSON.stringify({ name: "Ana" }))).toMatchObject({
      name: "Ana",
      initial: "A",
      avatar: "",
    });
  });

  it("inicial vem da primeira letra do nome, maiúscula", () => {
    expect(initialFromName("maria")).toBe("M");
    expect(initialFromName("  zé")).toBe("Z");
    expect(initialFromName("")).toBe("G");
  });

  it("salvar no Perfil reflete na hora: leitura nova + evento na mesma aba", () => {
    expect(getProfileIdentity().name).toBe("gbzin");
    let notified = 0;
    const onChange = () => {
      notified += 1;
      // É assim que o useSyncExternalStore relê: snapshot novo, outra referência.
      expect(getProfileIdentity().name).toBe("junior");
    };
    // Outro arquivo de teste pode ter instalado um window falso antes:
    // captura o evento direto, sem depender do fake da vez.
    const listeners = new Set<() => void>();
    const original = {
      add: window.addEventListener,
      remove: window.removeEventListener,
      dispatch: window.dispatchEvent,
    };
    window.addEventListener = ((_type: string, fn: () => void) =>
      void listeners.add(fn)) as typeof window.addEventListener;
    window.removeEventListener = ((_type: string, fn: () => void) =>
      void listeners.delete(fn)) as typeof window.removeEventListener;
    window.dispatchEvent = ((event: Event) => {
      if (event.type === "vyron:profile-changed") listeners.forEach((fn) => fn());
      return true;
    }) as typeof window.dispatchEvent;
    window.addEventListener("vyron:profile-changed", onChange);
    try {
      window.localStorage.setItem(
        PROFILE_STORAGE_KEY,
        JSON.stringify({ name: "junior", avatar: "data:image/png;base64,xyz" }),
      );
      notifyProfileChanged();
    } finally {
      window.removeEventListener("vyron:profile-changed", onChange);
      window.addEventListener = original.add;
      window.removeEventListener = original.remove;
      window.dispatchEvent = original.dispatch;
    }
    expect(notified).toBe(1);
    expect(getProfileIdentity()).toMatchObject({ name: "junior", initial: "J" });
  });

  it("console do coração vem de profile.console, mesmo sem nome/foto", () => {
    expect(parseProfileIdentity(JSON.stringify({ console: "PS2" }))).toMatchObject({
      name: "gbzin",
      console: "PS2",
    });
    expect(parseProfileIdentity(JSON.stringify({ name: "Ana", console: 42 })).console).toBe("");
  });

  it("saveProfileConsole grava profile.console preservando o resto do Perfil", () => {
    window.localStorage.setItem(
      PROFILE_STORAGE_KEY,
      JSON.stringify({ name: "junior", avatar: "data:x", bio: "oi" }),
    );
    saveProfileConsole("SUPER NINTENDO");
    const saved = JSON.parse(window.localStorage.getItem(PROFILE_STORAGE_KEY) ?? "{}");
    expect(saved).toMatchObject({
      name: "junior",
      avatar: "data:x",
      bio: "oi",
      console: "SUPER NINTENDO",
    });
    expect(getProfileIdentity()).toMatchObject({ name: "junior", console: "SUPER NINTENDO" });
  });

  it("snapshot é estável enquanto nada muda (sem loop de render)", () => {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify({ name: "junior" }));
    expect(getProfileIdentity()).toBe(getProfileIdentity());
  });
});

describe("saudação do Início por horário", () => {
  it("madrugada e noite são Boa noite", () => {
    expect(greetingForHour(0)).toBe("Boa madrugada");
    expect(greetingForHour(4)).toBe("Boa madrugada");
    expect(greetingForHour(18)).toBe("Boa noite");
    expect(greetingForHour(23)).toBe("Boa noite");
  });

  it("manhã é Bom dia e tarde é Boa tarde, nas bordas certas", () => {
    expect(greetingForHour(5)).toBe("Bom dia");
    expect(greetingForHour(11)).toBe("Bom dia");
    expect(greetingForHour(12)).toBe("Boa tarde");
    expect(greetingForHour(17)).toBe("Boa tarde");
  });
});
