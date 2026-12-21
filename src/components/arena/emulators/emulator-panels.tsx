"use client";

import Image from "@/components/arena/image";
import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { hasAsset } from "@/lib/assets";
import { graphicsPresets, type Emulator, type EmulatorSetting } from "@/lib/emulators";
import { cn } from "@/lib/utils";
import { ToastButton } from "@/components/arena/toast-button";

const panel = "rounded-2xl border border-border bg-card/60 p-5";

function Segmented({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string;
  options: { id: string; label: string }[];
  value: string;
  onChange: (id: string) => void;
  className?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn("flex gap-1 rounded-xl bg-secondary p-1", className)}
    >
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={o.id === value}
          onClick={() => onChange(o.id)}
          className={cn(
            "min-w-0 flex-1 rounded-lg px-1.5 py-2.5 text-[13px] font-semibold tracking-tight whitespace-nowrap transition sm:px-2.5 sm:text-sm",
            o.id === value
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground/40 hover:text-muted-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function SettingValue({ setting }: { setting: EmulatorSetting }) {
  const tone = setting.tone ?? "plain";
  if (tone === "on") {
    return (
      <dd className="flex items-center gap-2 font-semibold tabular-nums text-primary">
        <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
        {setting.value}
      </dd>
    );
  }
  return (
    <dd
      className={cn(
        "font-semibold tabular-nums",
        tone === "accent" && "text-primary",
        tone === "off" && "font-medium text-muted-foreground/40",
      )}
    >
      {setting.value}
    </dd>
  );
}

/** Valores de cada nível no PCSX2 (o Personalizado começa igual ao nível que estava). */
const pcsx2PresetValues: Record<string, Record<string, string>> = {
  baixo: {
    "Resolução interna": "1x · 448p",
    "Filtro anisotrópico": "2x",
    "Patches de widescreen": "Ligado",
    "Nitidez (AMD CAS)": "Desligado",
  },
  medio: {
    "Resolução interna": "2x · 896p",
    "Filtro anisotrópico": "4x",
    "Patches de widescreen": "Ligado",
    "Nitidez (AMD CAS)": "Desligado",
  },
  alto: {
    "Resolução interna": "3x · 1344p",
    "Filtro anisotrópico": "8x",
    "Patches de widescreen": "Ligado",
    "Nitidez (AMD CAS)": "Ligado",
  },
  ultra: {
    "Resolução interna": "4x · 1792p",
    "Filtro anisotrópico": "16x",
    "Patches de widescreen": "Ligado",
    "Nitidez (AMD CAS)": "Ligado",
  },
};

/** Opções do dropdown de um item do Personalizado; null = item sem opções conhecidas. */
function customOptions(emulator: Emulator, setting: EmulatorSetting): string[] | null {
  const { label, value } = setting;
  if (value === "Ligado" || value === "Desligado") return ["Ligado", "Desligado"];
  if (label.startsWith("Filtro anisotrópico")) {
    const x = value.includes("×") ? "×" : "x";
    return ["Desligado", `2${x}`, `4${x}`, `8${x}`, `16${x}`];
  }
  if (emulator.id === "pcsx2" && label === "Resolução interna") {
    return ["1x · 448p", "2x · 896p", "3x · 1344p", "4x · 1792p", "5x · 2240p", "6x · 2688p"];
  }
  const scale = value.match(/^(\d+)× · (\d+)p$/);
  if (scale) {
    const base = Math.round(Number(scale[2]) / Number(scale[1]));
    return [1, 2, 3, 4].map((n) => `${n}× · ${base * n}p`);
  }
  const percent = value.match(/^(\d+)% · (\d+)p$/);
  if (percent) {
    const base = Math.round((Number(percent[2]) * 100) / Number(percent[1]));
    return [100, 150, 200, 300].map((n) => `${n}% · ${Math.round((base * n) / 100)}p`);
  }
  return null;
}

function CustomSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative shrink-0">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 min-w-[132px] cursor-pointer appearance-none rounded-lg border border-white/10 bg-black/50 pr-9 pl-3.5 text-sm font-semibold text-primary tabular-nums transition outline-none hover:border-white/20 focus:border-primary/60 [&>option]:bg-neutral-900 [&>option]:text-white"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
    </div>
  );
}

export function GraphicsPanel({ emulator }: { emulator: Emulator }) {
  const storageKey = `vyron.graphics.${emulator.id}`;
  const [preset, setPreset] = useState(graphicsPresets[0]?.id ?? "baixo");
  const [custom, setCustom] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const [choice, setChoice] = useState(0);
  const activePreset = graphicsPresets.find((p) => p.id === preset) ?? graphicsPresets[0]!;
  const isCustom = preset === "personalizado";

  // Recupera o nível salvo deste emulador (só no cliente, pra não divergir do SSR).
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return;
      const parsed: unknown = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return;
      const stored = parsed as { preset?: unknown; custom?: unknown };
      if (
        typeof stored.preset === "string" &&
        graphicsPresets.some((p) => p.id === stored.preset)
      ) {
        setPreset(stored.preset);
        setSaved(true);
      }
      if (stored.custom && typeof stored.custom === "object") {
        const entries = Object.entries(stored.custom as Record<string, unknown>).filter(
          (entry): entry is [string, string] => typeof entry[1] === "string",
        );
        if (entries.length > 0) setCustom(Object.fromEntries(entries));
      }
    } catch {
      /* storage indisponível */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  if (!emulator.settings) return null;
  const settings = emulator.settings;

  const persist = (nextPreset: string, nextCustom: Record<string, string>) => {
    setSaved(true);
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({ preset: nextPreset, custom: nextCustom }),
      );
    } catch {
      /* storage indisponível */
    }
  };

  const presetValue = (level: string, setting: EmulatorSetting): string =>
    (emulator.id === "pcsx2" ? pcsx2PresetValues[level]?.[setting.label] : undefined) ??
    setting.value;

  const changePreset = (next: string) => {
    let nextCustom = custom;
    // Primeira vez no Personalizado: começa igual ao nível que estava.
    if (next === "personalizado" && Object.keys(custom).length === 0) {
      nextCustom = Object.fromEntries(settings.map((s) => [s.label, presetValue(preset, s)]));
      // PCSX2: o Personalizado abre nos valores do print (nível Ultra).
      if (emulator.id === "pcsx2") {
        nextCustom = { ...nextCustom, ...pcsx2PresetValues.ultra };
      }
      setCustom(nextCustom);
    }
    setPreset(next);
    persist(next, nextCustom);
  };

  const changeCustom = (label: string, value: string) => {
    const nextCustom = { ...custom, [label]: value };
    setCustom(nextCustom);
    persist(preset, nextCustom);
  };

  return (
    <section className={panel} aria-labelledby="graficos-title">
      <div className="flex items-center justify-between gap-4">
        <h3 id="graficos-title" className="text-base font-bold tracking-tight">
          Gráficos
        </h3>
        {saved ? (
          <span className="text-xs font-medium text-muted-foreground">
            Salvo · vale no próximo jogo
          </span>
        ) : null}
      </div>
      <Segmented
        label="Qualidade gráfica"
        options={graphicsPresets}
        value={preset}
        onChange={changePreset}
        className="mt-4"
      />
      <p className="mt-4 border-b border-border pb-4 text-sm text-muted-foreground">
        {activePreset.description}
      </p>
      <dl className="text-sm">
        {settings.map((s) => {
          const value = isCustom ? (custom[s.label] ?? presetValue("ultra", s)) : presetValue(preset, s);
          const options = isCustom ? customOptions(emulator, { ...s, value }) : null;
          const off = value === "Desligado";
          return (
            <div
              key={s.label}
              className="flex items-center justify-between gap-4 border-b border-border py-3 last:border-b-0"
            >
              <dt className={cn(off && !isCustom && "text-muted-foreground/40")}>{s.label}</dt>
              {options ? (
                <CustomSelect
                  label={s.label}
                  value={options.includes(value) ? value : options[0]!}
                  options={options}
                  onChange={(v) => changeCustom(s.label, v)}
                />
              ) : (
                <SettingValue
                  setting={{ ...s, value, tone: off ? "off" : s.tone === "off" ? "on" : s.tone }}
                />
              )}
            </div>
          );
        })}
      </dl>
      {emulator.choice ? (
        <div className="flex flex-col gap-3 border-t border-border pt-4 2xl:flex-row 2xl:items-center 2xl:justify-between 2xl:gap-6">
          <div className="min-w-0">
            <p className="text-sm font-semibold tracking-tight">{emulator.choice.label}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-pretty text-muted-foreground">
              {emulator.choice.description}
            </p>
          </div>
          <Segmented
            label={emulator.choice.label}
            options={emulator.choice.options.map((o, i) => ({ id: String(i), label: o }))}
            value={String(choice)}
            onChange={(id) => setChoice(Number(id))}
            className="w-full 2xl:w-auto 2xl:shrink-0"
          />
        </div>
      ) : null}
    </section>
  );
}

function AdjustmentRow({
  label,
  description,
  options,
  value,
  onChange,
}: {
  label: string;
  description: string;
  options: { id: string; label: string }[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-border py-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className={cn("min-w-0 transition-opacity", value === "off" && "opacity-40")}>
        <p className="text-sm font-semibold tracking-tight">{label}</p>
        <p className="mt-1 text-[13px] leading-relaxed text-pretty text-muted-foreground">
          {description}
        </p>
      </div>
      <Segmented
        label={label}
        options={options}
        value={value}
        onChange={onChange}
        className="w-full shrink-0 sm:w-auto"
      />
    </div>
  );
}

const onOff = [
  { id: "on", label: "Ligado" },
  { id: "off", label: "Desligado" },
];

export function AdjustmentsPanel({
  emulator,
  installed,
}: {
  emulator: Emulator;
  installed: boolean;
}) {
  const [renderer, setRenderer] = useState("d3d11");
  const [vsync, setVsync] = useState("on");
  const [showFps, setShowFps] = useState("off");
  const [fastBoot, setFastBoot] = useState("on");
  const consoleName = emulator.consoles[0]?.name ?? "console";

  return (
    <section className={panel} aria-labelledby="ajustes-title">
      <div className="flex items-center justify-between gap-4">
        <h3 id="ajustes-title" className="text-base font-bold tracking-tight">
          Ajustes
        </h3>
        <span className="text-right text-xs font-medium text-muted-foreground">
          Salvo · vale ao abrir pelo launcher
        </span>
      </div>
      {installed ? (
        <div>
          <AdjustmentRow
            label="Renderizador"
            description="Troque se o jogo fechar sozinho ou a imagem sair errada."
            options={[
              { id: "vulkan", label: "Vulkan" },
              { id: "d3d11", label: "D3D11" },
              { id: "d3d12", label: "D3D12" },
              { id: "opengl", label: "OpenGL" },
            ]}
            value={renderer}
            onChange={setRenderer}
          />
          <AdjustmentRow
            label="VSync"
            description="Evita a imagem cortada. Desligado pode dar um pouco mais de velocidade."
            options={onOff}
            value={vsync}
            onChange={setVsync}
          />
          <AdjustmentRow
            label="Mostrar FPS"
            description="Mostra os quadros por segundo no canto da tela, durante o jogo."
            options={onOff}
            value={showFps}
            onChange={setShowFps}
          />
          <AdjustmentRow
            label="Início rápido"
            description={`Pula a tela de abertura do ${consoleName}.`}
            options={onOff}
            value={fastBoot}
            onChange={setFastBoot}
          />
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">
          Instale o {emulator.name} para ver e mudar os ajustes dele.
        </p>
      )}
    </section>
  );
}

export function ConsolesPanel({ emulator }: { emulator: Emulator }) {
  const total = emulator.totalConsoles ?? emulator.consoles.length;
  const many = emulator.consoles.length > 3;

  return (
    <section className={panel}>
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold tracking-tight">Abre os jogos de</h3>
        <span className="text-xs font-medium text-muted-foreground tabular-nums">
          {total} {total === 1 ? "console" : "consoles"}
        </span>
      </div>
      <ul
        className={cn(
          "mt-4",
          many ? "grid grid-cols-3 gap-x-4 gap-y-2" : "flex flex-wrap gap-x-10 gap-y-4",
        )}
      >
        {emulator.consoles.map((c) => (
          <li
            key={c.id}
            className={cn("flex items-center", many ? "h-20 justify-center" : "h-20 px-4")}
          >
            {hasAsset(`/images/emulators/console-${c.id}.png`) ? (
              <Image
                src={`/images/emulators/console-${c.id}.png`}
                alt={c.name}
                title={c.name}
                width={c.width}
                height={c.height}
                className="h-auto max-h-full w-auto max-w-full mix-blend-lighten"
              />
            ) : (
              <span className="text-center text-sm font-semibold tracking-tight">{c.name}</span>
            )}
          </li>
        ))}
      </ul>
      {emulator.totalConsoles && emulator.totalConsoles > emulator.consoles.length ? (
        <ToastButton
          message={`${emulator.name} abre ${emulator.totalConsoles} consoles`}
          description="A lista completa aparece depois de instalar."
          className="mt-4 text-sm text-muted-foreground transition hover:text-foreground"
        >
          Mostrar todos os {emulator.totalConsoles}
        </ToastButton>
      ) : null}
    </section>
  );
}
