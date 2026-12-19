import { CircleDot, Gamepad2, Gauge } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PadState } from "./use-gamepads";

const baseLabels = ["A", "B", "X", "Y", "LB", "RB", "LT", "RT", "−", "+", "L3", "R3", "↑", "↓", "←", "→", "Home"];
const clamp = (value: number) => Math.min(1, Math.max(-1, value));
const percent = (value: number) => Math.round(Math.min(1, Math.max(0, value)) * 100);

function Stick({ label, x, y }: { label: string; x: number | undefined; y: number | undefined }) {
  const available = x !== undefined && y !== undefined;
  return (
    <div className="pad-stick-diagnostic">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <svg viewBox="0 0 100 100" className="pad-stick-crosshair" role="img" aria-label={available ? `Posição do analógico ${label}: X ${x.toFixed(2)}, Y ${y.toFixed(2)}` : `Analógico ${label} aguardando dados`}>
        <circle cx="50" cy="50" r="43" fill="#171321" stroke="#76618d" strokeWidth="1.25" />
        <circle cx="50" cy="50" r="28" fill="none" stroke="#534465" strokeDasharray="2 4" />
        <path d="M7 50H93 M50 7V93" stroke="#69587c" strokeWidth="0.9" />
        <circle cx="50" cy="50" r="2" fill="#b2a0ce" />
        {available && <circle cx={50 + clamp(x) * 38} cy={50 + clamp(y) * 38} r="6.5" fill="#b990ff" stroke="#e3ceff" strokeWidth="1" style={{ filter: "drop-shadow(0 0 5px #995aff)" }} />}
      </svg>
      <p className="font-mono text-[11px] tabular-nums text-muted-foreground">
        {available ? `X ${x.toFixed(2)} · Y ${y.toFixed(2)}` : "X — · Y —"}
      </p>
    </div>
  );
}

export function PadDiagnostics({ pad }: { pad: PadState | undefined }) {
  const labels = [...baseLabels];
  if (pad?.kind === "playstation") labels.splice(0, 8, "✕", "○", "□", "△", "L1", "R1", "L2", "R2");
  if (pad?.kind === "nintendo") labels.splice(0, 8, "B", "A", "Y", "X", "L", "R", "ZL", "ZR");
  const activeCount = pad?.values.filter((value) => value > 0.5).length;
  const extraCount = Math.max(0, (pad?.values.length ?? 0) - labels.length);
  for (let i = 0; i < extraCount; i++) labels.push(`B${baseLabels.length + i + 1}`);
  return (
    <section className="pad-diagnostics mt-5" aria-label="Diagnóstico de entradas">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold tracking-tight">Diagnóstico em tempo real</h2>
        <span className={cn("pad-diagnostic-state text-xs font-medium", pad && "pad-diagnostic-live")}>
          <span aria-hidden="true" />
          {pad ? "Recebendo entradas" : "Aguardando conexão"}
        </span>
      </div>
      <div className="pad-diagnostics-grid">
        <div className="pad-diagnostic-card">
          <header className="pad-diagnostic-header">
            <Gamepad2 className="size-4" aria-hidden="true" />
            <h3>Botões</h3>
            <span className="ml-auto text-xs text-muted-foreground">{pad ? `${activeCount} ativos` : "—"}</span>
          </header>
          <div className="pad-button-grid">
            {labels.map((label, index) => {
              const value = pad?.values[index];
              const pressed = value !== undefined && value > 0.5;
              return (
                <span key={index} title={`Botão ${index + 1}${value === undefined ? " – sem dados" : pressed ? " – pressionado" : " – solto"}`} className="pad-input-key" data-pressed={pressed ? "true" : "false"} data-available={value !== undefined ? "true" : "false"}>{label}</span>
              );
            })}
          </div>
        </div>
        <div className="pad-diagnostic-card">
          <header className="pad-diagnostic-header">
            <CircleDot className="size-4" aria-hidden="true" />
            <h3>Analógicos</h3>
          </header>
          <div className="pad-sticks-grid">
            <Stick label="Esquerdo" x={pad?.axes[0]} y={pad?.axes[1]} />
            <Stick label="Direito" x={pad?.axes[2]} y={pad?.axes[3]} />
          </div>
        </div>
        <div className="pad-diagnostic-card">
          <header className="pad-diagnostic-header">
            <Gauge className="size-4" aria-hidden="true" />
            <h3>Gatilhos</h3>
          </header>
          <div className="pad-trigger-readings">
            {[{ label: "Esquerdo", key: labels[6], index: 6 }, { label: "Direito", key: labels[7], index: 7 }].map((trigger) => {
              const value = pad?.values[trigger.index];
              const level = value === undefined ? undefined : percent(value);
              return (
                <div key={trigger.index} className="pad-trigger-reading">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-muted-foreground">{trigger.key} · {trigger.label}</span>
                    <span className="font-mono tabular-nums text-foreground">{level === undefined ? "—" : `${level}%`}</span>
                  </div>
                  <div className="pad-trigger-meter" role={level === undefined ? undefined : "meter"} aria-label={`Gatilho ${trigger.label}`} aria-valuemin={level === undefined ? undefined : 0} aria-valuemax={level === undefined ? undefined : 100} aria-valuenow={level} aria-valuetext={level === undefined ? "Sem dados" : `${level}%`}>
                    <div style={{ width: `${level ?? 0}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
