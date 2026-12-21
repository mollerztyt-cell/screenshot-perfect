"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  SkipForward,
  WandSparkles,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ControllerDiagram, type DiagramHighlight } from "./controller-diagram";
import type { PadState } from "./use-gamepads";

export const MAPPING_STORAGE_KEY = "vyron.controllerMapping";
export const MAPPING_PROFILES = ["Padrão"] as const;
/** Único perfil existente. */
export type MappingProfile = (typeof MAPPING_PROFILES)[number];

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
  profiles: Record<string, ControllerMapping | undefined>;
};

type Step = {
  id: string;
  name: string;
  icon: string;
  highlight: DiagramHighlight;
  /** Standard-mapping index expected when simulating without a pad. */
  simulated: Exclude<MappedInput, null>;
};

const btn = (index: number): DiagramHighlight => ({ type: "button", index });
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

export function loadStoredMappings(): StoredMappings {
  const fallback: StoredMappings = { activeProfile: "Padrão", profiles: {} };
  try {
    const raw = localStorage.getItem(MAPPING_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StoredMappings>;
    // Migração: só existe o perfil "Padrão" — qualquer outro perfil
    // salvo (Arcade, Invertido, criados) é descartado.
    const padrao = parsed.profiles?.["Padrão"];
    return {
      activeProfile: "Padrão",
      profiles: padrao ? { "Padrão": { ...padrao, profile: "Padrão" } } : {},
    };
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
};

export function ControllerMapping({ pad }: Props) {
  const profile: MappingProfile = "Padrão";
  const [mappings, setMappings] = useState<Record<string, ControllerMapping | undefined>>({});
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [confirmClear, setConfirmClear] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const mappingRef = useRef<Record<string, MappedInput>>({});
  const armedRef = useRef(true);
  const prevButtonsRef = useRef<boolean[]>([]);

  const saved = mappings[profile] ?? null;

  useEffect(() => {
    const stored = loadStoredMappings();
    // Grava de volta já migrado (só "Padrão") no localStorage.
    persistMappings(stored);
    setMappings(stored.profiles);
  }, []);

  const persist = useCallback(
    (next: Partial<StoredMappings>) => {
      persistMappings({
        activeProfile: "Padrão",
        profiles: next.profiles ?? mappings,
      });
    },
    [mappings],
  );

  const step = MAPPING_STEPS[stepIndex];

  const finish = useCallback(
    (mapping: Record<string, MappedInput>) => {
      const result: ControllerMapping = {
        profile,
        padId: pad?.id ?? null,
        kind: pad?.kind ?? null,
        mapping,
        updatedAt: new Date().toISOString(),
      };
      const nextMappings = { ...mappings, [profile]: result };
      setMappings(nextMappings);
      persist({ profiles: nextMappings });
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
    mappingRef.current = {};
    armedRef.current = false;
    prevButtonsRef.current = [];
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
      const gamepad =
        (pad ? navigator.getGamepads?.()[pad.index] : null) ??
        Array.from(navigator.getGamepads?.() ?? []).find((p) => p) ??
        null;
      if (!gamepad) {
        armedRef.current = true;
        return;
      }
      const pressed = gamepad.buttons.map((b) => b.pressed || b.value > 0.5);
      const axesNeutral = gamepad.axes.every((a) => Math.abs(a) < 0.35);
      if (!armedRef.current) {
        // Espera soltar tudo pra um aperto não vazar pro próximo passo.
        if (!pressed.some(Boolean) && axesNeutral) armedRef.current = true;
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
      if (current.highlight.type === "axis") {
        const axisIndex = gamepad.axes.findIndex((a) => Math.abs(a) > 0.6);
        if (axisIndex >= 0) {
          advance({ type: "axis", index: axisIndex, sign: (gamepad.axes[axisIndex] ?? 0) > 0 ? 1 : -1 });
        }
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
    if (!open && !done) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        setDone(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [done, open]);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const clearMapping = () => {
    const nextMappings = { ...mappings };
    delete nextMappings[profile];
    setMappings(nextMappings);
    setConfirmClear(false);
    setMenuOpen(false);
    persist({ profiles: nextMappings });
  };


  return (
    <>
      {/* Só botão de mapear + dropdown Perfil (único perfil: Padrão). */}
      <div className="mt-6 ml-auto flex w-full max-w-[380px] flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={start}
          className="flex shrink-0 items-center gap-2 rounded-2xl bg-[#1f8fff] px-5 py-3 text-[15px] font-bold whitespace-nowrap text-white shadow-[0_10px_30px_rgb(31_143_255/0.35)] transition hover:bg-[#3aa0ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1f8fff]"
        >
          <WandSparkles className="size-5" aria-hidden="true" />
          {saved ? "Mapear de novo" : "Mapear botões"}
        </button>
        <div ref={menuRef} className="relative">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label="Perfil de mapeamento"
            onClick={() => {
              setConfirmClear(false);
              setMenuOpen((value) => !value);
            }}
            className={cn(
              "relative block h-[48px] min-w-[148px] rounded-2xl border bg-[#14131c] pr-10 pl-3.5 text-left transition",
              menuOpen ? "border-[#1f8fff]" : "border-white/15 hover:border-white/30",
            )}
          >
            <span className="block text-[11px] leading-tight font-medium text-muted-foreground">
              Perfil
            </span>
            <span className="block truncate text-base leading-tight font-bold text-white">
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
              role="menu"
              aria-label="Perfil de mapeamento"
              className="absolute top-[calc(100%+6px)] right-0 z-40 w-60 overflow-hidden rounded-xl border border-white/15 bg-[#17161f] py-1 shadow-2xl"
            >
              <div
                role="menuitemradio"
                aria-checked="true"
                className="flex w-full items-center gap-2 bg-[#b9d9f7] px-3.5 py-2 text-left text-[15px] font-semibold text-black"
              >
                <span className="min-w-0 flex-1 truncate">{profile}</span>
                {saved && (
                  <span
                    aria-label="Com mapeamento salvo"
                    className="size-1.5 shrink-0 rounded-full bg-[#1f8fff]"
                  />
                )}
              </div>
              {saved &&
                (confirmClear ? (
                  <div className="flex items-center gap-3 px-3.5 py-2 text-sm">
                    <span className="min-w-0 flex-1 text-muted-foreground">
                      Limpar mapeamento?
                    </span>
                    <button
                      type="button"
                      onClick={clearMapping}
                      className="shrink-0 font-semibold text-red-400 transition hover:text-red-300"
                    >
                      Confirmar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="shrink-0 font-medium text-muted-foreground transition hover:text-white"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => setConfirmClear(true)}
                    className="w-full px-3.5 py-2 text-left text-sm text-muted-foreground transition hover:bg-white/10 hover:text-white"
                  >
                    Limpar mapeamento
                  </button>
                ))}
            </div>
          )}
        </div>
        {saved && (
          <p role="status" className="w-full text-right text-xs text-muted-foreground">
            Mapeamento salvo{saved.padId ? "" : " (simulado)"} — vale pra todos os
            emuladores.
          </p>
        )}
      </div>

      {open && step && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mapear botões do controle"
          className="fixed inset-0 z-50 flex flex-col items-center overflow-y-auto bg-black px-6 py-8 [background-image:radial-gradient(circle,rgb(255_255_255/0.07)_1px,transparent_1px)] [background-size:26px_26px]"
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
                    i <= stepIndex ? "bg-[#2e9bff]" : "bg-white/15",
                  )}
                />
              ))}
            </div>
            <span className="text-sm font-bold tabular-nums">
              {stepIndex + 1}/{MAPPING_STEPS.length}
            </span>
          </div>

          <div className="flex w-full max-w-[680px] flex-1 items-center justify-center py-8">
            <ControllerDiagram
              pad={pad}
              highlight={step.highlight}
              onHighlightClick={pad ? undefined : () => advance(step.simulated)}
              className="w-full"
            />
          </div>

          <div className="flex flex-col items-center text-center">
            <p className="flex items-center gap-3.5 text-3xl font-extrabold tracking-tight sm:text-4xl">
              <span
                aria-hidden="true"
                className="flex size-12 items-center justify-center rounded-xl bg-[#1f8fff] text-xl font-bold text-white"
              >
                {step.icon}
              </span>
              {step.name}
            </p>
            <p className="mt-4 flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <span className="size-2 animate-pulse rounded-full bg-[#2e9bff]" aria-hidden="true" />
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
            role="dialog"
            aria-modal="true"
            aria-label="Controle ensinado"
            className="relative w-full max-w-md rounded-3xl border border-white/10 bg-[#100f16] px-8 py-10 text-center shadow-2xl"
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
