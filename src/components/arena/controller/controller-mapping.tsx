"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  Gem,
  Plus,
  SkipForward,
  WandSparkles,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ComfortCompareHeader, ComfortUpsellModal } from "@/components/arena/comfort-upsell-modal";
import { useComfort } from "@/lib/comfort";
import { useModalFocus } from "@/lib/use-modal-focus";
import { OWN_LAYOUTS, ownPadFor, padLabels, type OwnPad } from "./pad-layouts";
import { OwnPadPhoto, type PadHighlight } from "./pad-photo";
import type { PadState } from "./use-gamepads";

export const MAPPING_STORAGE_KEY = "vyron.controllerMapping";
export const DEFAULT_PROFILE = "Padrão";
export const MAX_PROFILES = 5;
/** Nome do perfil: "Padrão" ou um criado pelo usuário (até 5 por controle). */
export type MappingProfile = string;

export type MappedInput =
  | { type: "button"; index: number }
  | { type: "axis"; index: number; sign: 1 | -1 }
  | null;

export type ControllerMapping = {
  profile: MappingProfile;
  padId: string | null;
  kind: PadState["kind"] | null;
  mapping: Record<string, MappedInput>;
  updatedAt: string;
};

type StoredMappings = {
  activeProfile: MappingProfile;
  profileNames: string[];
  profiles: Record<string, ControllerMapping | undefined>;
};

type Step = {
  id: string;
  name: string;
  icon: string;
  highlight: PadHighlight;
  /** Standard-mapping index expected when simulating without a pad. */
  simulated: Exclude<MappedInput, null>;
};

const btn = (index: number): PadHighlight => ({ type: "button", index });
const simBtn = (index: number): Exclude<MappedInput, null> => ({ type: "button", index });

// 20 passos: ação, ombros/gatilhos, direcionais, cliques dos analógicos,
// Select/Start/Home e os eixos dos analógicos (horizontal/vertical do
// esquerdo + horizontal do direito identificam os dois pares de eixos).
export const MAPPING_STEPS: Step[] = [
  { id: "face-bottom", name: "Botão de baixo", icon: "✕", highlight: btn(0), simulated: simBtn(0) },
  { id: "face-right", name: "Botão da direita", icon: "○", highlight: btn(1), simulated: simBtn(1) },
  { id: "face-left", name: "Botão da esquerda", icon: "□", highlight: btn(2), simulated: simBtn(2) },
  { id: "face-top", name: "Botão de cima", icon: "△", highlight: btn(3), simulated: simBtn(3) },
  { id: "l1", name: "L1", icon: "L1", highlight: btn(4), simulated: simBtn(4) },
  { id: "r1", name: "R1", icon: "R1", highlight: btn(5), simulated: simBtn(5) },
  { id: "l2", name: "L2", icon: "L2", highlight: btn(6), simulated: simBtn(6) },
  { id: "r2", name: "R2", icon: "R2", highlight: btn(7), simulated: simBtn(7) },
  { id: "dpad-up", name: "Direcional para cima", icon: "↑", highlight: btn(12), simulated: simBtn(12) },
  { id: "dpad-down", name: "Direcional para baixo", icon: "↓", highlight: btn(13), simulated: simBtn(13) },
  { id: "dpad-left", name: "Direcional para a esquerda", icon: "←", highlight: btn(14), simulated: simBtn(14) },
  { id: "dpad-right", name: "Direcional para a direita", icon: "→", highlight: btn(15), simulated: simBtn(15) },
  { id: "l3", name: "Clique do analógico esquerdo (L3)", icon: "L3", highlight: btn(10), simulated: simBtn(10) },
  { id: "r3", name: "Clique do analógico direito (R3)", icon: "R3", highlight: btn(11), simulated: simBtn(11) },
  { id: "select", name: "Select", icon: "−", highlight: btn(8), simulated: simBtn(8) },
  { id: "start", name: "Start", icon: "+", highlight: btn(9), simulated: simBtn(9) },
  { id: "home", name: "Home", icon: "⌂", highlight: btn(16), simulated: simBtn(16) },
  {
    id: "left-stick-left",
    name: "Analógico esquerdo para a esquerda",
    icon: "←",
    highlight: { type: "axis", stick: "left", direction: "left" },
    simulated: { type: "axis", index: 0, sign: -1 },
  },
  {
    id: "left-stick-up",
    name: "Analógico esquerdo para cima",
    icon: "↑",
    highlight: { type: "axis", stick: "left", direction: "up" },
    simulated: { type: "axis", index: 1, sign: -1 },
  },
  {
    id: "right-stick-right",
    name: "Analógico direito para a direita",
    icon: "→",
    highlight: { type: "axis", stick: "right", direction: "right" },
    simulated: { type: "axis", index: 2, sign: 1 },
  },
];

const FALLBACK_KIND: Record<OwnPad, PadState["kind"]> = {
  xone: "xbox",
  ds4: "playstation",
  ds5: "playstation",
  swpro: "nintendo",
};

const REMOVED_PROFILES = new Set(["Arcade", "Invertido"]);

/** Só o perfil Padrão é livre; os demais são do Comfort (criar E usar). */
export function canUseProfile(name: string, comfort: boolean): boolean {
  return name === DEFAULT_PROFILE || comfort;
}

/**
 * Eixos em repouso em relação à posição capturada no início do mapeamento.
 * Controles genéricos expõem gatilho como eixo parado em -1 (e analógico
 * gasto tem drift): comparar com zero travaria o assistente esperando um
 * neutro que nunca vem.
 */
export function axesAtRest(axes: readonly number[], baseline: readonly number[]): boolean {
  return axes.every((a, i) => Math.abs(a - (baseline[i] ?? 0)) < 0.35);
}

/**
 * Eixo aceito num passo de analógico: direção certa (empurrar pra direita
 * não vale pro passo "esquerda"), eixo ainda não usado em outro passo e
 * movimento de verdade a partir do repouso — eixo de gatilho parado em -1
 * tem desvio zero e não é capturado como se fosse o analógico.
 */
export function pickAxisInput(
  axes: readonly number[],
  baseline: readonly number[],
  expectedSign: 1 | -1,
  usedAxes: ReadonlySet<number>,
): { type: "axis"; index: number; sign: 1 | -1 } | null {
  for (let i = 0; i < axes.length; i++) {
    const value = axes[i] ?? 0;
    const rest = baseline[i] ?? 0;
    if (usedAxes.has(i)) continue;
    if (Math.sign(value) !== expectedSign || Math.abs(value) <= 0.6) continue;
    if (Math.abs(value - rest) <= 0.4) continue;
    return { type: "axis", index: i, sign: expectedSign };
  }
  return null;
}

const PAD_KINDS = new Set(["xbox", "playstation", "nintendo", "generic"]);

function sanitizeMapping(value: unknown, profile: string): ControllerMapping | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  const rawMapping = raw["mapping"];
  if (!rawMapping || typeof rawMapping !== "object" || Array.isArray(rawMapping)) return null;
  const mapping: Record<string, MappedInput> = {};
  for (const [stepId, input] of Object.entries(rawMapping as Record<string, unknown>)) {
    if (input === null) {
      mapping[stepId] = null;
      continue;
    }
    if (!input || typeof input !== "object") continue;
    const entry = input as Record<string, unknown>;
    const type = entry["type"];
    const index = entry["index"];
    const sign = entry["sign"];
    if (!Number.isInteger(index) || (index as number) < 0) continue;
    if (type === "button") mapping[stepId] = { type: "button", index: index as number };
    else if (type === "axis" && (sign === 1 || sign === -1)) {
      mapping[stepId] = { type: "axis", index: index as number, sign };
    }
  }
  const padId = raw["padId"];
  const kind = raw["kind"];
  const updatedAt = raw["updatedAt"];
  return {
    profile,
    padId: typeof padId === "string" ? padId : null,
    kind:
      typeof kind === "string" && PAD_KINDS.has(kind)
        ? (kind as ControllerMapping["kind"])
        : null,
    mapping,
    updatedAt: typeof updatedAt === "string" ? updatedAt : "",
  };
}

export function loadStoredMappings(): StoredMappings {
  const fallback: StoredMappings = {
    activeProfile: DEFAULT_PROFILE,
    profileNames: [DEFAULT_PROFILE],
    profiles: {},
  };
  try {
    const raw = localStorage.getItem(MAPPING_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StoredMappings>;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return fallback;
    // Migração: "Arcade"/"Invertido" não existem mais — descarta os dois
    // (nome e mapeamento) e mantém "Padrão" + perfis criados pelo usuário.
    // Nome normalizado igual ao da criação (trim, sem duplicar por caixa):
    // storage editado/corrompido não pode virar perfil-fantasma.
    const names: string[] = [DEFAULT_PROFILE];
    const addName = (value: unknown): string | null => {
      if (typeof value !== "string") return null;
      const name = value.trim();
      if (!name || REMOVED_PROFILES.has(name)) return null;
      const existing = names.find((n) => n.toLowerCase() === name.toLowerCase());
      if (existing) return existing;
      if (names.length >= MAX_PROFILES) return null;
      names.push(name);
      return name;
    };
    if (Array.isArray(parsed.profileNames)) {
      for (const name of parsed.profileNames) addName(name);
    }
    const profiles: Record<string, ControllerMapping | undefined> = {};
    if (parsed.profiles && typeof parsed.profiles === "object" && !Array.isArray(parsed.profiles)) {
      for (const [rawName, value] of Object.entries(parsed.profiles)) {
        const name = addName(rawName);
        if (!name) continue;
        const mapping = sanitizeMapping(value, name);
        if (mapping) profiles[name] = mapping;
      }
    }
    const storedActive = parsed.activeProfile;
    const activeProfile =
      typeof storedActive === "string"
        ? (names.find((n) => n.toLowerCase() === storedActive.trim().toLowerCase()) ??
          DEFAULT_PROFILE)
        : DEFAULT_PROFILE;
    return { activeProfile, profileNames: names, profiles };
  } catch {
    return fallback;
  }
}

function persistMappings(stored: StoredMappings) {
  try {
    localStorage.setItem(MAPPING_STORAGE_KEY, JSON.stringify(stored));
  } catch {
    // Storage cheio/bloqueado: o fluxo visual continua, só não persiste.
  }
}

type Props = {
  pad: PadState | undefined;
  /** Foto usada quando não tem controle ligado. */
  fallback?: OwnPad;
};

export function ControllerMapping({ pad, fallback = "xone" }: Props) {
  const [profile, setProfile] = useState<MappingProfile>(DEFAULT_PROFILE);
  const [profileNames, setProfileNames] = useState<string[]>([DEFAULT_PROFILE]);
  const [mappings, setMappings] = useState<Record<string, ControllerMapping | undefined>>({});
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [confirmClear, setConfirmClear] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [comfortOpen, setComfortOpen] = useState(false);
  const comfort = useComfort();
  const [newProfileName, setNewProfileName] = useState("");
  const [profileError, setProfileError] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);
  const mapButtonRef = useRef<HTMLButtonElement>(null);
  // Esc continua no efeito compartilhado abaixo (fecha assistente,
  // "Controle ensinado" e Comfort); o hook aqui só prende o Tab.
  const mappingDialogRef = useModalFocus({ open });
  const doneDialogRef = useModalFocus({ open: done, restoreTo: mapButtonRef });
  const mappingRef = useRef<Record<string, MappedInput>>({});
  const armedRef = useRef(true);
  const prevButtonsRef = useRef<boolean[]>([]);
  // Controle presente ao abrir o assistente: se ele cair no meio, o
  // mapeamento espera ele voltar em vez de ouvir outro controle que
  // estiver plugado (e gravar o padId errado no fim).
  const startPadRef = useRef<{ index: number; id: string; kind: PadState["kind"] } | null>(null);
  const axisBaselineRef = useRef<number[]>([]);
  const axisStableRef = useRef<{ key: string; frames: number }>({ key: "", frames: 0 });

  const saved = mappings[profile] ?? null;

  useEffect(() => {
    const stored = loadStoredMappings();
    // Grava de volta já migrado (sem Arcade/Invertido) no localStorage.
    persistMappings(stored);
    setProfile(stored.activeProfile);
    setProfileNames(stored.profileNames);
    setMappings(stored.profiles);
  }, []);

  // Outra aba mexeu nos perfis: recarrega em vez de sobrescrever com o
  // estado velho desta aba no próximo persist. Com o assistente aberto,
  // não troca o perfil debaixo do mapeamento em andamento.
  useEffect(() => {
    if (open) return;
    const onStorage = (event: StorageEvent) => {
      if (event.key !== MAPPING_STORAGE_KEY) return;
      const stored = loadStoredMappings();
      setProfile(stored.activeProfile);
      setProfileNames(stored.profileNames);
      setMappings(stored.profiles);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [open]);

  const persist = useCallback(
    (next: Partial<StoredMappings>) => {
      persistMappings({
        activeProfile: next.activeProfile ?? profile,
        profileNames: next.profileNames ?? profileNames,
        profiles: next.profiles ?? mappings,
      });
    },
    [mappings, profile, profileNames],
  );

  const step = MAPPING_STEPS[stepIndex];
  // O passo fala do jeito do controle ligado: LB no Xbox, L1 no PlayStation.
  const written =
    step?.highlight.type === "button" && step.highlight.index < 8
      ? padLabels(pad?.kind ?? FALLBACK_KIND[fallback])[step.highlight.index]
      : undefined;
  const stepIcon = written ?? step?.icon;
  const stepName =
    written && step?.highlight.type === "button" && step.highlight.index > 3
      ? written
      : step?.name;

  const finish = useCallback(
    (mapping: Record<string, MappedInput>) => {
      // Pulou todos os passos: não grava mapeamento vazio por cima do
      // anterior nem marca o perfil como "Seu mapeamento" sem nada dentro.
      if (Object.values(mapping).some((input) => input !== null)) {
        const result: ControllerMapping = {
          profile,
          padId: startPadRef.current?.id ?? pad?.id ?? null,
          kind: startPadRef.current?.kind ?? pad?.kind ?? null,
          mapping,
          updatedAt: new Date().toISOString(),
        };
        const nextMappings = { ...mappings, [profile]: result };
        setMappings(nextMappings);
        persist({ profiles: nextMappings });
      }
      setOpen(false);
      setDone(true);
    },
    [mappings, pad, persist, profile],
  );

  const advance = useCallback(
    (input: MappedInput) => {
      const current = MAPPING_STEPS[stepIndex];
      if (!current) return;
      mappingRef.current = { ...mappingRef.current, [current.id]: input };
      armedRef.current = false;
      if (stepIndex + 1 >= MAPPING_STEPS.length) {
        finish(mappingRef.current);
      } else {
        setStepIndex(stepIndex + 1);
      }
    },
    [finish, stepIndex],
  );

  const start = () => {
    // Perfil extra ativo sem Comfort (ex.: criado com ?comfort=1 ou flag
    // perdida): mapear nele também é do Comfort, não só criar.
    if (!canUseProfile(profile, comfort)) {
      setComfortOpen(true);
      return;
    }
    mappingRef.current = {};
    armedRef.current = false;
    prevButtonsRef.current = [];
    startPadRef.current = pad ? { index: pad.index, id: pad.id, kind: pad.kind } : null;
    const live = pad ? navigator.getGamepads?.()[pad.index] : null;
    axisBaselineRef.current = live ? [...live.axes] : [];
    axisStableRef.current = { key: "", frames: 0 };
    setStepIndex(0);
    setDone(false);
    setOpen(true);
  };

  // Escuta o controle de verdade enquanto o assistente está aberto.
  useEffect(() => {
    if (!open) return;
    let frame = 0;
    const poll = () => {
      frame = requestAnimationFrame(poll);
      const startPad = startPadRef.current;
      const candidate = startPad
        ? navigator.getGamepads?.()[startPad.index]
        : ((pad ? navigator.getGamepads?.()[pad.index] : null) ??
          Array.from(navigator.getGamepads?.() ?? []).find((p) => p) ??
          null);
      // Começou com controle: só ouve ele. Caiu no meio, espera voltar
      // (prevButtons limpo pra botão segurado na reconexão não contar).
      const gamepad =
        candidate && (!startPad || candidate.id === startPad.id) ? candidate : null;
      if (!gamepad) {
        armedRef.current = true;
        prevButtonsRef.current = [];
        return;
      }
      if (axisBaselineRef.current.length !== gamepad.axes.length) {
        axisBaselineRef.current = [...gamepad.axes];
      }
      const pressed = gamepad.buttons.map((b) => b.pressed || b.value > 0.5);
      // Repouso capturado com analógico segurado (ou controle que entrou
      // no meio do assistente) ficaria errado pra sempre: eixo parado,
      // sem botão apertado, por ~1/3s vira o novo repouso.
      const axesKey = gamepad.axes.map((a) => Math.round(a * 20)).join(",");
      if (!pressed.some(Boolean) && axesKey === axisStableRef.current.key) {
        axisStableRef.current.frames += 1;
      } else {
        axisStableRef.current = { key: axesKey, frames: 0 };
      }
      if (
        axisStableRef.current.frames >= 20 &&
        !axesAtRest(gamepad.axes, axisBaselineRef.current)
      ) {
        axisBaselineRef.current = [...gamepad.axes];
      }
      if (!armedRef.current) {
        // Espera soltar tudo pra um aperto não vazar pro próximo passo.
        if (!pressed.some(Boolean) && axesAtRest(gamepad.axes, axisBaselineRef.current)) {
          armedRef.current = true;
        }
        prevButtonsRef.current = pressed;
        return;
      }
      const current = MAPPING_STEPS[stepIndex];
      if (!current) return;
      const usedButtons = new Set(
        Object.values(mappingRef.current)
          .filter((m): m is { type: "button"; index: number } => m?.type === "button")
          .map((m) => m.index),
      );
      if (current.highlight.type === "axis" && current.simulated.type === "axis") {
        const usedAxes = new Set(
          Object.values(mappingRef.current)
            .filter((m): m is { type: "axis"; index: number; sign: 1 | -1 } => m?.type === "axis")
            .map((m) => m.index),
        );
        const input = pickAxisInput(
          gamepad.axes,
          axisBaselineRef.current,
          current.simulated.sign,
          usedAxes,
        );
        if (input) advance(input);
      } else {
        const pressedIndex = pressed.findIndex(
          (isPressed, i) => isPressed && !prevButtonsRef.current[i] && !usedButtons.has(i),
        );
        if (pressedIndex >= 0) advance({ type: "button", index: pressedIndex });
      }
      prevButtonsRef.current = pressed;
    };
    frame = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(frame);
  }, [advance, open, pad, stepIndex]);

  useEffect(() => {
    if (!open && !done && !comfortOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        setDone(false);
        setComfortOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [comfortOpen, done, open]);

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    setConfirmClear(null);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) closeMenu();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeMenu();
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [closeMenu, menuOpen]);

  const selectProfile = (name: string) => {
    if (!canUseProfile(name, comfort)) {
      closeMenu();
      setComfortOpen(true);
      return;
    }
    setProfile(name);
    persist({ activeProfile: name });
    closeMenu();
  };


  const createProfile = () => {
    const name = newProfileName.trim();
    if (!name) {
      setProfileError("Dê um nome pro perfil.");
      return;
    }
    if (REMOVED_PROFILES.has(name) || profileNames.some((n) => n.toLowerCase() === name.toLowerCase())) {
      setProfileError("Já existe um perfil com esse nome.");
      return;
    }
    if (profileNames.length >= MAX_PROFILES) {
      setProfileError(`Máximo de ${MAX_PROFILES} perfis por controle.`);
      return;
    }
    const nextNames = [...profileNames, name];
    setProfileNames(nextNames);
    setProfile(name);
    setNewProfileName("");
    setProfileError("");
    persist({ profileNames: nextNames, activeProfile: name });
    closeMenu();
  };

  const clearMapping = (name: string) => {
    const nextMappings = { ...mappings };
    delete nextMappings[name];
    setMappings(nextMappings);
    setConfirmClear(null);
    persist({ profiles: nextMappings });
  };


  return (
    <>
      {/* Sem painel fixo: só botão de mapear + dropdown Perfil lado a lado.
          O popup "Perfis deste controle" abre ACIMA do dropdown ao clicar. */}
      <div className="flex w-full items-center gap-2">
        <button
          ref={mapButtonRef}
          type="button"
          onClick={start}
          className="flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-white px-3 text-sm font-bold whitespace-nowrap text-[#0b0b12] transition hover:bg-white/90"
        >
          <WandSparkles className="size-[18px]" aria-hidden="true" />
          {saved ? "Mapear de novo" : "Mapear botões"}
        </button>
        <div ref={menuRef} className="relative">
          <button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            aria-label="Perfil de mapeamento"
            onClick={() => (menuOpen ? closeMenu() : setMenuOpen(true))}
            className={cn(
              "relative block h-12 w-[136px] rounded-xl border bg-[#14131c] pr-9 pl-3.5 text-left transition",
              menuOpen ? "border-violet-400" : "border-white/15 hover:border-white/30",
            )}
          >
            <span className="block text-[11px] leading-tight font-medium text-muted-foreground">
              Perfil
            </span>
            <span className="block max-w-[140px] truncate text-base leading-tight font-bold text-white">
              {profile}
            </span>
            <ChevronDown
              className={cn(
                "pointer-events-none absolute top-1/2 right-3.5 size-5 -translate-y-1/2 text-muted-foreground transition-transform",
                menuOpen && "rotate-180",
              )}
              aria-hidden="true"
            />
          </button>

          {menuOpen && (
            <div
              role="dialog"
              aria-label="Perfis deste controle"
              className="absolute right-0 bottom-[calc(100%+8px)] z-40 w-[min(340px,calc(100vw-2rem))] rounded-2xl border border-white/10 bg-[#100f16] p-3.5 shadow-2xl"
            >
              <h3 className="px-1 text-sm font-bold text-white">Perfis deste controle</h3>
              <div className="mt-2.5 space-y-2">
                {profileNames.map((name) => {
                  const selected = name === profile;
                  const hasMapping = Boolean(mappings[name]);
                  return (
                    <div
                      key={name}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2.5",
                        selected ? "bg-white/10" : "bg-white/[0.04]",
                      )}
                    >
                      <button
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        aria-label={`Selecionar perfil ${name}`}
                        onClick={() => selectProfile(name)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "flex size-[18px] shrink-0 items-center justify-center rounded-full border-2",
                            selected ? "border-violet-400" : "border-white/30",
                          )}
                        >
                          {selected && <span className="size-2 rounded-full bg-violet-400" />}
                        </span>
                        <span className="min-w-0">
                          <span className="flex items-center gap-1.5 truncate text-[15px] leading-tight font-bold text-white">
                            {name}
                            {name !== DEFAULT_PROFILE && (
                              <Gem className="size-3.5 shrink-0 text-violet-300" aria-label="Vyron Comfort" />
                            )}
                          </span>
                          <span className="block truncate text-[13px] leading-tight text-muted-foreground">
                            {hasMapping ? "Seu mapeamento" : "Sem mapeamento ainda"}
                          </span>
                        </span>
                      </button>
                      {hasMapping &&
                        (confirmClear === name ? (
                          <span className="flex shrink-0 items-center gap-2.5 text-sm">
                            <button
                              type="button"
                              onClick={() => clearMapping(name)}
                              className="font-semibold text-red-400 transition hover:text-red-300"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmClear(null)}
                              className="font-medium text-muted-foreground transition hover:text-white"
                            >
                              Cancelar
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmClear(name)}
                            className="shrink-0 text-sm font-semibold text-white/80 transition hover:text-white"
                          >
                            Limpar
                          </button>
                        ))}
                    </div>
                  );
                })}

                {comfort ? (
                  <div className="rounded-xl border border-violet-400/25 bg-violet-500/10 px-3 py-2.5">
                    <p className="flex items-center gap-1 text-[15px] leading-tight font-bold text-white">
                      <Plus className="size-4" aria-hidden="true" />
                      Criar perfil
                      <span className="ml-1 text-[12px] font-medium text-muted-foreground">
                        {profileNames.length}/{MAX_PROFILES}
                      </span>
                    </p>
                    <div className="mt-2 flex gap-2">
                      <input
                        value={newProfileName}
                        onChange={(e) => {
                          setNewProfileName(e.target.value);
                          setProfileError("");
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") createProfile();
                        }}
                        placeholder="Nome do perfil (ex.: Luta)"
                        aria-label="Nome do novo perfil"
                        maxLength={24}
                        className="h-10 min-w-0 flex-1 rounded-lg border border-white/15 bg-black/50 px-3 text-sm font-semibold text-white outline-none placeholder:text-white/35 focus:border-violet-400/70"
                      />
                      <button
                        type="button"
                        onClick={createProfile}
                        disabled={profileNames.length >= MAX_PROFILES}
                        className="h-10 shrink-0 rounded-lg bg-violet-600 px-4 text-sm font-bold text-white transition hover:bg-violet-500 disabled:opacity-40"
                      >
                        Criar
                      </button>
                    </div>
                    {profileError ? (
                      <p className="mt-1.5 text-[12px] font-medium text-red-400">{profileError}</p>
                    ) : (
                      <p className="mt-1.5 text-[12px] text-muted-foreground">
                        Depois é só mapear os botões nesse perfil.
                      </p>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      closeMenu();
                      setComfortOpen(true);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl border border-violet-400/25 bg-violet-500/10 px-3 py-2.5 text-left transition hover:bg-violet-500/15"
                  >
                    <Gem className="size-5 shrink-0 text-violet-300" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="flex items-center gap-1 text-[15px] leading-tight font-bold text-white">
                        <Plus className="size-4" aria-hidden="true" />
                        Criar perfis
                      </span>
                      <span className="block truncate text-[13px] leading-tight text-muted-foreground">
                        Até {MAX_PROFILES} por controle, com o Vyron Comfort
                      </span>
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {comfortOpen && (
        <ComfortUpsellModal
          title="Perfis de controle são do Vyron Comfort"
          description="Até 5 mapeamentos por controle, salvos na sua conta: um para luta, outro para corrida, e cada console com o seu."
          onClose={() => setComfortOpen(false)}
          header={<ComfortCompareHeader />}
        />
      )}

      {open && step && (
        <div
          ref={mappingDialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label="Mapear botões do controle"
          data-pad-listen
          className="fixed inset-0 z-50 flex flex-col items-center overflow-y-auto bg-[#09080d] px-6 pt-8 pb-24 outline-none"
        >
          <button
            type="button"
            aria-label="Cancelar mapeamento"
            onClick={() => setOpen(false)}
            className="absolute top-5 right-5 rounded-full p-2 text-muted-foreground transition hover:bg-white/10 hover:text-white"
          >
            <X className="size-6" aria-hidden="true" />
          </button>

          <div className="flex w-full max-w-3xl items-center gap-4">
            <div
              className="flex flex-1 gap-1.5"
              role="progressbar"
              aria-valuemin={1}
              aria-valuemax={MAPPING_STEPS.length}
              aria-valuenow={stepIndex + 1}
              aria-label={`Passo ${stepIndex + 1} de ${MAPPING_STEPS.length}`}
            >
              {MAPPING_STEPS.map((s, i) => (
                <span
                  key={s.id}
                  className={cn(
                    "h-1.5 flex-1 rounded-full",
                    i <= stepIndex ? "bg-violet-400" : "bg-white/15",
                  )}
                />
              ))}
            </div>
            <span className="text-sm font-bold tabular-nums">
              {stepIndex + 1}/{MAPPING_STEPS.length}
            </span>
          </div>

          <div className="flex w-full flex-1 items-center justify-center py-5">
            <OwnPadPhoto
              layout={OWN_LAYOUTS[pad ? ownPadFor(pad) : fallback]}
              pad={pad}
              highlight={step.highlight}
              onHighlightClick={pad ? undefined : () => advance(step.simulated)}
              label={`${step.name} destacado no controle`}
              className="pd-ask-photo"
            />
          </div>

          <div className="flex flex-col items-center text-center">
            <p className="flex items-center gap-3.5 text-3xl font-extrabold tracking-tight sm:text-4xl">
              <span
                aria-hidden="true"
                className="flex size-12 items-center justify-center rounded-xl bg-white text-xl font-bold text-[#0b0b12]"
              >
                {stepIcon}
              </span>
              {stepName}
            </p>
            <p className="mt-4 flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <span className="size-2 animate-pulse rounded-full bg-violet-400" aria-hidden="true" />
              {pad
                ? "Aperte o que está piscando"
                : "Sem controle conectado: clique no botão que está piscando pra simular"}
            </p>
            <button
              type="button"
              onClick={() => advance(null)}
              className="mt-5 flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold transition hover:bg-white/15"
            >
              <SkipForward className="size-4" aria-hidden="true" />
              Não tenho esse botão
            </button>
          </div>
        </div>
      )}

      {done && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-6 backdrop-blur-sm">
          <div
            ref={doneDialogRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label="Controle ensinado"
            className="relative w-full max-w-md rounded-3xl border border-white/10 bg-[#100f16] px-8 py-10 text-center shadow-2xl outline-none"
          >
            <button
              type="button"
              aria-label="Fechar"
              onClick={() => setDone(false)}
              className="absolute top-4 right-4 rounded-full p-1.5 text-muted-foreground transition hover:bg-white/10 hover:text-white"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
            <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-emerald-400/15">
              <CheckCircle2 className="size-9 text-emerald-400" aria-hidden="true" />
            </span>
            <h2 className="mt-6 text-3xl font-extrabold tracking-tight">Controle ensinado</h2>
            <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">
              Agora ele vale pra todos os emuladores. Pode abrir o jogo.
            </p>
            <button
              type="button"
              onClick={() => setDone(false)}
              className="mt-8 rounded-2xl bg-gradient-to-r from-[#8b3dff] to-[#c13dff] px-10 py-3.5 text-base font-bold text-white shadow-[0_10px_30px_rgb(139_61_255/0.4)] transition hover:brightness-110"
            >
              Pronto
            </button>
          </div>
        </div>
      )}
    </>
  );
}
