import { beforeEach, describe, expect, it } from "vitest";
import {
  axesAtRest,
  canUseProfile,
  DEFAULT_PROFILE,
  loadStoredMappings,
  MAPPING_STORAGE_KEY,
  MAX_PROFILES,
  pickAxisInput,
} from "@/components/arena/controller/controller-mapping";
import { diffPads, type PadState } from "@/components/arena/controller/use-gamepads";

// `bun test` roda sem DOM: localStorage mínimo pro loadStoredMappings.
const store = new Map<string, string>();
Object.assign(globalThis, {
  localStorage: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
  },
});

const seed = (value: unknown) =>
  store.set(MAPPING_STORAGE_KEY, typeof value === "string" ? value : JSON.stringify(value));

beforeEach(() => store.clear());

describe("perfis e Comfort", () => {
  it("Padrão é livre; perfil extra exige Comfort pra usar, não só pra criar", () => {
    expect(canUseProfile(DEFAULT_PROFILE, false)).toBe(true);
    expect(canUseProfile("Luta", false)).toBe(false);
    expect(canUseProfile("Luta", true)).toBe(true);
  });
});

describe("loadStoredMappings", () => {
  it("sem nada salvo, só o Padrão", () => {
    expect(loadStoredMappings()).toEqual({
      activeProfile: DEFAULT_PROFILE,
      profileNames: [DEFAULT_PROFILE],
      profiles: {},
    });
  });

  it("JSON quebrado ou de outro tipo cai no fallback", () => {
    seed("{oops");
    expect(loadStoredMappings().profileNames).toEqual([DEFAULT_PROFILE]);
    seed('"Luta"');
    expect(loadStoredMappings().profileNames).toEqual([DEFAULT_PROFILE]);
    seed("null");
    expect(loadStoredMappings().profileNames).toEqual([DEFAULT_PROFILE]);
  });

  it("profileNames que não é lista não vira perfil por caractere", () => {
    seed({ activeProfile: "Luta", profileNames: "Luta", profiles: {} });
    const loaded = loadStoredMappings();
    expect(loaded.profileNames).toEqual([DEFAULT_PROFILE]);
    expect(loaded.activeProfile).toBe(DEFAULT_PROFILE);
  });

  it("normaliza nome (trim/caixa), descarta removidos e respeita o teto", () => {
    seed({
      activeProfile: " luta ",
      profileNames: ["Padrão", " Luta ", "luta", "Arcade", "Invertido", "Corrida", "FPS", "RPG", "Extra"],
      profiles: {},
    });
    const loaded = loadStoredMappings();
    expect(loaded.profileNames).toEqual([DEFAULT_PROFILE, "Luta", "Corrida", "FPS", "RPG"]);
    expect(loaded.profileNames).toHaveLength(MAX_PROFILES);
    expect(loaded.activeProfile).toBe("Luta");
  });

  it("mapeamento inválido não marca o perfil como mapeado; entradas ruins caem", () => {
    seed({
      activeProfile: "Luta",
      profileNames: ["Padrão", "Luta", "Corrida"],
      profiles: {
        Luta: "não é objeto",
        Corrida: {
          profile: "Outro",
          padId: 42,
          kind: "sega",
          updatedAt: null,
          mapping: {
            "face-bottom": { type: "button", index: 0 },
            l1: { type: "button", index: -1 },
            r1: { type: "axis", index: 2, sign: 0 },
            home: null,
            start: { type: "hat", index: 9 },
          },
        },
      },
    });
    const loaded = loadStoredMappings();
    expect(loaded.profiles["Luta"]).toBeUndefined();
    expect(loaded.profiles["Corrida"]).toEqual({
      profile: "Corrida",
      padId: null,
      kind: null,
      updatedAt: "",
      mapping: { "face-bottom": { type: "button", index: 0 }, home: null },
    });
  });

  it("perfil só no mapa de mapeamentos entra na lista; removido não volta", () => {
    seed({
      activeProfile: "Arcade",
      profileNames: ["Padrão"],
      profiles: {
        Arcade: { mapping: { "face-bottom": { type: "button", index: 0 } } },
        Luta: { mapping: { "face-bottom": { type: "button", index: 1 } } },
      },
    });
    const loaded = loadStoredMappings();
    expect(loaded.profileNames).toEqual([DEFAULT_PROFILE, "Luta"]);
    expect(loaded.activeProfile).toBe(DEFAULT_PROFILE);
    expect(loaded.profiles["Luta"]?.mapping["face-bottom"]).toEqual({ type: "button", index: 1 });
  });
});

describe("passos de analógico", () => {
  it("direção errada não é aceita", () => {
    expect(pickAxisInput([0.9, 0], [0, 0], -1, new Set())).toBeNull();
    expect(pickAxisInput([-0.9, 0], [0, 0], -1, new Set())).toEqual({
      type: "axis",
      index: 0,
      sign: -1,
    });
  });

  it("eixo já usado em outro passo não repete", () => {
    expect(pickAxisInput([-0.9, -0.9], [0, 0], -1, new Set([0]))).toEqual({
      type: "axis",
      index: 1,
      sign: -1,
    });
    expect(pickAxisInput([-0.9, 0], [0, 0], -1, new Set([0]))).toBeNull();
  });

  it("gatilho parado em -1 não é capturado nem trava o repouso", () => {
    const axes = [0, 0, 0, 0, -1, -1];
    expect(axesAtRest(axes, axes)).toBe(true);
    expect(pickAxisInput(axes, axes, -1, new Set())).toBeNull();
    // Empurrar o analógico de verdade continua valendo.
    expect(pickAxisInput([-0.9, 0, 0, 0, -1, -1], axes, -1, new Set())).toEqual({
      type: "axis",
      index: 0,
      sign: -1,
    });
  });

  it("drift constante é repouso; movimento a partir dele conta", () => {
    const baseline = [0.4, 0];
    expect(axesAtRest([0.42, 0], baseline)).toBe(true);
    expect(pickAxisInput([1, 0], baseline, 1, new Set())).toEqual({
      type: "axis",
      index: 0,
      sign: 1,
    });
    expect(pickAxisInput([-1, 0], baseline, 1, new Set())).toBeNull();
  });
});

describe("diffPads", () => {
  const pad = (index: number, id: string): PadState => ({
    index,
    id,
    kind: "generic",
    values: [],
    axes: [],
  });

  it("conecta, desconecta e troca no mesmo índice", () => {
    const known = new Map([[0, pad(0, "A")]]);
    expect(diffPads(known, [pad(0, "A")])).toEqual({ connected: [], disconnected: [] });
    expect(diffPads(known, [])).toEqual({ connected: [], disconnected: [pad(0, "A")] });
    expect(diffPads(known, [pad(0, "B"), pad(1, "C")])).toEqual({
      connected: [pad(0, "B"), pad(1, "C")],
      disconnected: [pad(0, "A")],
    });
  });
});
