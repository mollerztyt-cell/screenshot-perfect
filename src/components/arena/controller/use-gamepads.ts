"use client";

import { useEffect, useRef, useState } from "react";

export type PadKind = "xbox" | "playstation" | "nintendo" | "generic";

export type PadState = {
  id: string;
  index: number;
  kind: PadKind;
  values: number[];
  axes: number[];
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

function readPads(): PadState[] {
  return Array.from(navigator.getGamepads?.() ?? [])
    .filter((p): p is Gamepad => !!p)
    .map((p) => ({
      id: p.id,
      index: p.index,
      kind: getPadKind(p.id),
      values: p.buttons.map((b, index) => round(index === 6 || index === 7 ? b.value : b.pressed ? Math.max(b.value, 1) : b.value)),
      axes: p.axes.map((a) => (Math.abs(a) < 0.08 ? 0 : round(a))),
    }));
}

export function rumble(index: number) {
  const pad = navigator.getGamepads?.()[index];
  pad?.vibrationActuator
    ?.playEffect("dual-rumble", { duration: 220, strongMagnitude: 0.6, weakMagnitude: 0.4 })
    .catch(() => {});
}

type PadEvents = {
  onConnect?: (pad: PadState) => void;
  onDisconnect?: (pad: PadState) => void;
};

export function useGamepads(events: PadEvents) {
  const [pads, setPads] = useState<PadState[]>([]);
  const known = useRef(new Map<number, PadState>());
  const eventsRef = useRef(events);

  useEffect(() => {
    eventsRef.current = events;
  });

  useEffect(() => {
    let frame = 0;
    let lastKey = "";
    const poll = () => {
      const list = readPads();
      const present = new Set(list.map((p) => p.index));
      for (const pad of list) {
        const isNew = !known.current.has(pad.index);
        known.current.set(pad.index, pad);
        if (isNew) eventsRef.current.onConnect?.(pad);
      }
      for (const [index, pad] of known.current) {
        if (present.has(index)) continue;
        known.current.delete(index);
        eventsRef.current.onDisconnect?.(pad);
      }

      const key = JSON.stringify(list);
      if (key !== lastKey) {
        lastKey = key;
        setPads(list);
      }
      frame = requestAnimationFrame(poll);
    };
    frame = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(frame);
  }, []);

  return pads;
}
