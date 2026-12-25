"use client";

import { useEffect, useRef, useState } from "react";

export type PadKind = "xbox" | "playstation" | "nintendo" | "generic";

export type PadState = {
  id: string;
  index: number;
  kind: PadKind;
  values: number[];
  axes: number[];
  canRumble?: boolean;
};

export const padKindLabel: Record<PadKind, string> = {
  xbox: "Controle Xbox",
  playstation: "Controle PlayStation",
  nintendo: "Controle Nintendo",
  generic: "Controle genérico",
};

export function getPadKind(id: string): PadKind {
  const name = id.toLowerCase();
  if (name.includes("xbox") || name.includes("045e") || name.includes("xinput")) return "xbox";
  if (
    name.includes("054c") ||
    name.includes("dualsense") ||
    name.includes("dualshock") ||
    name.includes("playstation")
  )
    return "playstation";
  if (name.includes("057e") || name.includes("pro controller") || name.includes("joy-con"))
    return "nintendo";
  return "generic";
}

const round = (n: number) => Math.round(n * 100) / 100;

function supportsRumble(pad: Gamepad): boolean {
  const actuator = pad.vibrationActuator;
  if (!actuator || typeof actuator.playEffect !== "function") return false;
  const effects = (actuator as typeof actuator & { effects?: readonly string[] }).effects;
  return !effects || effects.includes("dual-rumble");
}

function readPads(): PadState[] {
  return Array.from(navigator.getGamepads?.() ?? [])
    .filter((p): p is Gamepad => !!p)
    .map((p) => ({
      id: p.id,
      index: p.index,
      kind: getPadKind(p.id),
      canRumble: supportsRumble(p),
      values: p.buttons.map((b, index) => round(index === 6 || index === 7 ? b.value : b.pressed ? Math.max(b.value, 1) : b.value)),
      axes: p.axes.map((a) => (Math.abs(a) < 0.08 ? 0 : round(a))),
    }));
}

export async function rumble(index: number, duration = 220): Promise<boolean> {
  try {
    const pad = navigator.getGamepads?.()[index];
    if (!pad || !supportsRumble(pad)) return false;
    const result = await pad.vibrationActuator?.playEffect("dual-rumble", {
      duration, strongMagnitude: 0.6, weakMagnitude: 0.4,
    });
    return result === "complete";
  } catch {
    return false;
  }
}

type PadEvents = {
  onConnect?: (pad: PadState) => void;
  onDisconnect?: (pad: PadState) => void;
};

/**
 * O que mudou entre o estado conhecido e a leitura atual. Troca de
 * controle no mesmo índice sem frame de ausência conta como desconectar
 * o velho e conectar o novo.
 */
export function diffPads(
  known: ReadonlyMap<number, PadState>,
  list: readonly PadState[],
): { connected: PadState[]; disconnected: PadState[] } {
  const connected: PadState[] = [];
  const disconnected: PadState[] = [];
  const present = new Map(list.map((p) => [p.index, p]));
  for (const [index, pad] of known) {
    const current = present.get(index);
    if (!current || current.id !== pad.id) disconnected.push(pad);
  }
  for (const pad of list) {
    if (known.get(pad.index)?.id !== pad.id) connected.push(pad);
  }
  return { connected, disconnected };
}

// Connection identity lives at module level so returning to a screen with
// the same pad still plugged in does not re-celebrate it. Every mounted
// consumer is notified: with a per-consumer check, whichever poll ran
// first marked the pad known and the others never saw the connect.
const knownPads = new Map<number, PadState>();
const subscribers = new Set<{ current: PadEvents }>();
let trackingDisconnects = false;

function ensureDisconnectTracking() {
  if (trackingDisconnects) return;
  trackingDisconnects = true;
  window.addEventListener("gamepaddisconnected", (event) => {
    // Nobody polling: forget the pad so a reconnect is celebrated when a
    // screen mounts again. With subscribers, their poll sees the absence
    // and broadcasts the disconnect with the last known state.
    if (subscribers.size === 0) knownPads.delete(event.gamepad.index);
  });
}

/** Controle que o Windows já enxerga, antes de apertar qualquer botão. */
export type NativeController = {
  id: string;
  name: string;
  kind: PadKind;
  connected: true;
  source: "windows";
};

type ControllersBridge = {
  list: () => Promise<NativeController[]>;
  onChange: (listener: (list: NativeController[]) => void) => () => void;
};

function controllersBridge(): ControllersBridge | undefined {
  if (typeof window === "undefined") return undefined;
  return (window as { vyronDesktop?: { controllers?: ControllersBridge } }).vyronDesktop?.controllers;
}

// Estado único: quem monta depois não recebe de novo o "conectou" de quem
// já estava plugado, e o aviso global não duplica com a Gamepad API.
let nativeCache: NativeController[] = [];
let nativeStarted = false;
const nativeSubscribers = new Set<{
  set: (list: NativeController[]) => void;
  events: { current: { onConnect?: (pad: NativeController) => void; onDisconnect?: (pad: NativeController) => void } };
}>();

export function nativeControllerKinds(): ReadonlySet<PadKind> {
  return new Set(nativeCache.map((pad) => pad.kind));
}

function applyNative(list: NativeController[]) {
  const next = Array.isArray(list) ? list.filter((pad) => pad?.id && pad?.name) : [];
  const known = new Map(nativeCache.map((pad) => [pad.id, pad]));
  const present = new Map(next.map((pad) => [pad.id, pad]));
  const connected = next.filter((pad) => !known.has(pad.id));
  const disconnected = nativeCache.filter((pad) => !present.has(pad.id));
  nativeCache = next;
  for (const sub of nativeSubscribers) {
    sub.set(next);
    for (const pad of disconnected) sub.events.current.onDisconnect?.(pad);
    for (const pad of connected) sub.events.current.onConnect?.(pad);
  }
}

export function useNativeControllers(events: {
  onConnect?: (pad: NativeController) => void;
  onDisconnect?: (pad: NativeController) => void;
} = {}) {
  const [pads, setPads] = useState<NativeController[]>(nativeCache);
  const eventsRef = useRef(events);
  useEffect(() => {
    eventsRef.current = events;
  });
  useEffect(() => {
    const bridge = controllersBridge();
    if (!bridge) return;
    const sub = { set: setPads, events: eventsRef };
    nativeSubscribers.add(sub);
    setPads(nativeCache);
    if (!nativeStarted) {
      nativeStarted = true;
      bridge.onChange(applyNative);
      void bridge.list().then(applyNative).catch(() => undefined);
    }
    return () => {
      nativeSubscribers.delete(sub);
    };
  }, []);
  return pads;
}

export function useGamepads(events: PadEvents) {
  const [pads, setPads] = useState<PadState[]>([]);
  const eventsRef = useRef(events);

  useEffect(() => {
    eventsRef.current = events;
  });

  useEffect(() => {
    ensureDisconnectTracking();
    subscribers.add(eventsRef);
    let frame = 0;
    let lastKey = "";
    const poll = () => {
      const list = readPads();
      const { connected, disconnected } = diffPads(knownPads, list);
      knownPads.clear();
      for (const pad of list) knownPads.set(pad.index, pad);
      for (const pad of disconnected) {
        for (const sub of subscribers) sub.current.onDisconnect?.(pad);
      }
      for (const pad of connected) {
        for (const sub of subscribers) sub.current.onConnect?.(pad);
      }

      const key = JSON.stringify(list);
      if (key !== lastKey) {
        lastKey = key;
        setPads(list);
      }
      frame = requestAnimationFrame(poll);
    };
    frame = requestAnimationFrame(poll);
    return () => {
      subscribers.delete(eventsRef);
      cancelAnimationFrame(frame);
    };
  }, []);

  return pads;
}
