import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Bluetooth, Check, RotateCcw, Usb, Vibrate } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ConsoleControl, ConsolePad, PadInput } from "./pad-layouts";
import type { PadState } from "./use-gamepads";

export type Brand = "xbox" | "playstation" | "nintendo";

const BRANDS: { id: Brand; name: string; pair: string }[] = [
  {
    id: "xbox",
    name: "Xbox",
    pair: "Segure o botãozinho de conexão, em cima, até o logo piscar rápido.",
  },
  {
    id: "playstation",
    name: "PlayStation",
    pair: "Segure PS e Create juntos (no PS4 é Share) até a luz piscar.",
  },
  {
    id: "nintendo",
    name: "Switch",
    pair: "Segure o botãozinho de conexão, em cima, até as luzes correrem.",
  },
];

/** Sem controle: como ligar cada um. */
export function ConnectPanel({
  brand,
  onBrand,
}: {
  brand: Brand;
  onBrand: (brand: Brand) => void;
}) {
  const [windows, setWindows] = useState(false);
  useEffect(() => setWindows(/Windows/i.test(navigator.userAgent)), []);
  const current = BRANDS.find((item) => item.id === brand);
  return (
    <>
      <h2 className="pd-panel-title">Ligue seu controle</h2>
      <div className="pd-brands" role="group" aria-label="Marca do controle">
        {BRANDS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={item.id === brand}
            onClick={() => onBrand(item.id)}
          >
            {item.name}
          </button>
        ))}
      </div>
      <div className="pd-way">
        <Usb className="size-5" aria-hidden="true" />
        <div>
          <h3>Com cabo</h3>
          <p>Plugue no USB e aperte qualquer botão.</p>
        </div>
      </div>
      <div className="pd-way">
        <Bluetooth className="size-5" aria-hidden="true" />
        <div>
          <h3>Sem fio</h3>
          <p>{current?.pair}</p>
          <p>Depois adicione o controle no Bluetooth do Windows.</p>
          {windows && (
            <a href="ms-settings:bluetooth" className="pd-link">
              Abrir o Bluetooth do Windows
            </a>
          )}
        </div>
      </div>
    </>
  );
}

type Rest = { x: number; y: number };

/** Onde cada analógico fica quando ninguém encosta: é o que mostra defeito. */
function useStickRest(index: number | undefined): (Rest | null)[] {
  const [rest, setRest] = useState<(Rest | null)[]>([null, null]);
  useEffect(() => {
    setRest([null, null]);
    if (index === undefined) return;
    let last: number[] = [];
    const still = [0, 0];
    const timer = window.setInterval(() => {
      const axes = navigator.getGamepads?.()[index]?.axes;
      if (!axes) return;
      [0, 1].forEach((side) => {
        const x = axes[side * 2];
        const y = axes[side * 2 + 1];
        if (x === undefined || y === undefined) return;
        const moved =
          Math.abs(x - (last[side * 2] ?? 9)) + Math.abs(y - (last[side * 2 + 1] ?? 9)) > 0.03;
        // Mais de um terço do curso é a mão segurando, não folga.
        still[side] = moved || Math.hypot(x, y) > 0.35 ? 0 : (still[side] ?? 0) + 1;
        if (still[side] === 6) {
          setRest((current) => current.map((item, i) => (i === side ? { x, y } : item)));
        }
      });
      last = [...axes];
    }, 120);
    return () => window.clearInterval(timer);
  }, [index]);
  return rest;
}

function restText(rest: Rest | null): { text: string; bad: boolean } {
  if (!rest) return { text: "Solte pra medir", bad: false };
  const pull = Math.hypot(rest.x, rest.y);
  if (pull < 0.06) return { text: "Centrado", bad: false };
  if (pull < 0.15) return { text: "Folga leve, normal", bad: false };
  const side =
    Math.abs(rest.x) > Math.abs(rest.y)
      ? rest.x > 0
        ? "pra direita"
        : "pra esquerda"
      : rest.y > 0
        ? "pra baixo"
        : "pra cima";
  return { text: `Puxa ${Math.round(pull * 100)}% ${side}`, bad: true };
}

const STICK_NAMES = ["Esquerdo", "Direito"];
/** O botão do logo fica de fora da conta: o Windows costuma guardar ele. */
const LOGO_BUTTON = 16;

export function TestPanel({
  pad,
  labels,
  tested,
  onReset,
  vibration,
  onVibrate,
}: {
  pad: PadState;
  labels: readonly string[];
  tested: ReadonlySet<number>;
  onReset: () => void;
  vibration: "running" | "complete" | "unavailable" | undefined;
  onVibrate: () => void;
}) {
  const buttons = labels
    .map((label, index) => ({ label, index }))
    .filter(({ index }) => index < pad.values.length);
  const counted = buttons.filter(({ index }) => index !== LOGO_BUTTON);
  const done = counted.filter(({ index }) => tested.has(index)).length;
  const complete = done === counted.length && counted.length > 0;
  const rest = useStickRest(pad.index);

  return (
    <>
      <div className="pd-panel-head">
        <h2 className="pd-panel-title">{complete ? "Tudo funcionando" : "Aperte tudo"}</h2>
        <span className={cn("pd-score", complete && "pd-score-done")} role="status">
          {complete && <Check className="size-4" strokeWidth={3} aria-hidden="true" />}
          {done} de {counted.length}
        </span>
      </div>
      <div className="pd-keys">
        {buttons.map(({ label, index }) => (
          <span
            key={index}
            className="pd-key"
            data-on={(pad.values[index] ?? 0) > 0.5 ? "" : undefined}
            data-ok={tested.has(index) ? "" : undefined}
            style={{ "--pd-fill": pad.values[index] ?? 0 } as CSSProperties}
          >
            {label}
          </span>
        ))}
      </div>

      <div className="pd-sticks">
        {STICK_NAMES.map((name, side) => {
          const x = pad.axes[side * 2];
          const y = pad.axes[side * 2 + 1];
          if (x === undefined || y === undefined) return null;
          const { text, bad } = restText(rest[side] ?? null);
          return (
            <div key={name} className="pd-stick">
              <span className="pd-dial" aria-hidden="true">
                <i style={{ transform: `translate(${x * 15}px, ${y * 15}px)` }} />
              </span>
              <span>
                <b>{name}</b>
                <span className={bad ? "pd-bad" : undefined}>{text}</span>
              </span>
            </div>
          );
        })}
      </div>

      <div className="pd-tools">
        {pad.canRumble && (
          <button type="button" onClick={onVibrate} disabled={vibration === "running"}>
            <Vibrate
              className={cn("size-4", vibration === "running" && "pd-shake")}
              aria-hidden="true"
            />
            {vibration === "running" ? "Vibrando…" : "Testar vibração"}
          </button>
        )}
        {done > 0 && (
          <button type="button" onClick={onReset}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Zerar
          </button>
        )}
      </div>
      {vibration === "unavailable" && (
        <p className="pd-tool-note" role="status">
          O controle não confirmou a vibração.
        </p>
      )}
    </>
  );
}

const STICK_WAY: Record<string, string> = {
  "2-1": "Direito ←",
  "21": "Direito →",
  "3-1": "Direito ↑",
  "31": "Direito ↓",
};

function inputLabel(input: PadInput | undefined, labels: readonly string[]): string {
  if (input === undefined) return "";
  if (typeof input === "number") return labels[input] ?? "";
  return STICK_WAY[`${input.axis}${input.sign}`] ?? "Analógico";
}

function Pair({
  control,
  own,
  on,
  onHover,
}: {
  control: ConsoleControl;
  own: string;
  on: boolean;
  onHover: (id: string | null) => void;
}) {
  return (
    <li
      className="pd-pair"
      data-on={on ? "" : undefined}
      onPointerEnter={() => onHover(control.id)}
      onPointerLeave={() => onHover(null)}
    >
      <span
        className="pd-cap"
        title={control.name}
        style={{ background: control.tone?.bg, color: control.tone?.fg }}
      >
        {control.label}
      </span>
      <span className="pd-own">{own}</span>
    </li>
  );
}

/** Qual é qual: o botão do console e o que vale por ele no controle da pessoa. */
export function LegendPanel({
  console: machine,
  labels,
  hovered,
  isOn,
  onHover,
}: {
  console: ConsolePad;
  labels: readonly string[];
  hovered: string | null;
  isOn: (input: PadInput) => boolean;
  onHover: (id: string | null) => void;
}) {
  const { layout } = machine;
  const lit = (control: ConsoleControl) => hovered === control.id || control.input.some(isOn);
  const wide: { id: string; label: string; own: string }[] = [
    {
      id: "dpad",
      label: "Direcional",
      own: machine.stickAsDpad ? "Direcional ou analógico" : "Direcional",
    },
  ];
  if (layout.left) {
    wide.push({ id: "left", label: "Analógico", own: "Analógico esquerdo" });
  }
  if (layout.right) {
    wide.push({
      id: "right",
      label: machine.id === "gc" ? "C amarelo" : "Analógico direito",
      own: "Analógico direito",
    });
  }
  return (
    <>
      <h2 className="pd-panel-title">Qual é qual</h2>
      <p className="pd-legend-head">
        <span>
          <i className="pd-dot-console" />
          {machine.name}
        </span>
        <span>
          <i className="pd-dot-own" />
          Seu controle
        </span>
      </p>
      <ul className="pd-pairs">
        {machine.controls.map((control) => (
          <Pair
            key={control.id}
            control={control}
            own={inputLabel(control.input[0], labels)}
            on={lit(control)}
            onHover={onHover}
          />
        ))}
      </ul>
      <ul className="pd-wide">
        {wide.map((row) => (
          <li
            key={row.id}
            data-on={hovered === row.id ? "" : undefined}
            onPointerEnter={() => onHover(row.id)}
            onPointerLeave={() => onHover(null)}
          >
            <b>{row.label}</b>
            <span>{row.own}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

const HOLD_MS = 650;

/** Segurar LB/RB (L1/R1) troca de console sem largar o controle. */
export function useHoldToSwitch(pad: PadState | undefined, onStep: (step: 1 | -1) => void) {
  const step = useRef(onStep);
  step.current = onStep;
  const left = (pad?.values[4] ?? 0) > 0.5;
  const right = (pad?.values[5] ?? 0) > 0.5;
  useEffect(() => {
    if (left === right) return;
    const timer = window.setInterval(() => step.current(right ? 1 : -1), HOLD_MS);
    return () => window.clearInterval(timer);
  }, [left, right]);
}
