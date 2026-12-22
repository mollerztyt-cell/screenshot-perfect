"use client";

import Image from "@/components/arena/image";
import { useEffect, useState } from "react";
import { ChevronDown, Gem, Lock } from "lucide-react";
import { ComfortUpsellModal } from "@/components/arena/comfort-upsell-modal";
import {
  COMFORT_GRAPHICS_PRESETS,
  hasComfort,
  isComfortGraphicsPreset,
  useComfort,
} from "@/lib/comfort";
import { hasAsset } from "@/lib/assets";
import {
  customGraphicsFromLevel,
  customGraphicsOptions,
  graphicsPresets,
  graphicsPresetValue,
  sanitizeCustomGraphics,
  validatedCustomValue,
  validatedEmulatorChoice,
  type Emulator,
  type EmulatorSetting,
} from "@/lib/emulators";
import { cn } from "@/lib/utils";

const panel = "rounded-2xl border border-border bg-card/60 p-5";

function Segmented({
  label,
  options,
  value,
  onChange,
  className,
  compact = false,
  lockedIds,
}: {
  label: string;
  options: { id: string; label: string }[];
  value: string;
  onChange: (id: string) => void;
  className?: string;
  compact?: boolean;
  lockedIds?: readonly string[];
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
          aria-label={lockedIds?.includes(o.id) ? `${o.label} (Vyron Comfort)` : o.label}
          className={cn(
            "flex min-w-0 flex-1 items-center justify-center gap-1 rounded-lg px-1.5 py-2.5 text-center text-[13px] font-semibold tracking-tight whitespace-nowrap transition",
            compact ? "px-2" : "sm:px-2.5 sm:text-sm",
            o.id === value
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground/40 hover:text-muted-foreground",
          )}
        >
          {lockedIds?.includes(o.id) ? <Lock className="size-3 shrink-0 opacity-70" aria-hidden="true" /> : null}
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
  const comfort = useComfort();
  const [comfortOpen, setComfortOpen] = useState(false);
  // Escolha extra (Filtro de TV / Renderizador): padrão é a primeira opção.
  const [choice, setChoice] = useState(() => validatedEmulatorChoice(emulator, undefined));
  const activePreset = graphicsPresets.find((p) => p.id === preset) ?? graphicsPresets[0]!;
  const isCustom = preset === "personalizado";

  // Recupera o nível salvo deste emulador (só no cliente, pra não divergir do SSR).
  useEffect(() => {
    setChoice(validatedEmulatorChoice(emulator, undefined));
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return;
      const parsed: unknown = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return;
      const stored = parsed as { preset?: unknown; custom?: unknown; choice?: unknown };
      if (emulator.choice && stored.choice !== undefined) {
        setChoice(validatedEmulatorChoice(emulator, stored.choice));
        setSaved(true);
      }
      if (
        typeof stored.preset === "string" &&
        graphicsPresets.some((p) => p.id === stored.preset)
      ) {
        // Nível acima do Baixo salvo só vale com o Comfort ativo; sem ele, cai pra Baixo.
        setPreset(
          isComfortGraphicsPreset(stored.preset) && !hasComfort() ? "baixo" : stored.preset,
        );
        setSaved(true);
      }
      if (stored.custom && typeof stored.custom === "object") {
        const entries = Object.entries(stored.custom as Record<string, unknown>).filter(
          (entry): entry is [string, string] => typeof entry[1] === "string",
        );
        if (entries.length > 0) {
          setCustom(sanitizeCustomGraphics(emulator, Object.fromEntries(entries)));
        }
      }
    } catch {
      /* storage indisponível */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  if (!emulator.settings) return null;
  const settings = emulator.settings;

  const persist = (
    nextPreset: string,
    nextCustom: Record<string, string>,
    nextChoice: string = choice,
  ) => {
    setSaved(true);
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({ preset: nextPreset, custom: nextCustom, choice: nextChoice }),
      );
    } catch {
      /* storage indisponível */
    }
  };

  const changePreset = (next: string) => {
    if (next === preset) return;
    if (isComfortGraphicsPreset(next) && !comfort) {
      setComfortOpen(true);
      return;
    }
    let nextCustom = custom;
    // Entrar no Personalizado começa igual ao nível que estava: copia os
    // valores daquele nível item a item, pra pessoa ajustar a partir dali.
    if (next === "personalizado") {
      nextCustom = customGraphicsFromLevel(emulator, preset);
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

  // Filtro de TV / Renderizador não muda com o nível: só a própria escolha salva.
  const changeChoice = (next: string) => {
    if (next === choice) return;
    setChoice(next);
    persist(preset, custom, next);
  };

  return (
    <section className={cn(panel, "@container")} aria-labelledby="graficos-title">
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
        lockedIds={comfort ? undefined : COMFORT_GRAPHICS_PRESETS}
        className="mt-4"
      />
      {comfortOpen && (
        <ComfortUpsellModal
          title="Médio, Alto, Ultra e Personalizado são do Vyron Comfort"
          description="Só o Baixo é livre. Com o Comfort você libera o Médio, o Alto, o Ultra e o Personalizado em cada emulador."
          onClose={() => setComfortOpen(false)}
          header={
            <div className="flex items-center justify-center bg-[radial-gradient(ellipse_70%_120%_at_50%_0%,_rgb(139_61_255/0.45)_0%,_rgb(60_20_120/0.25)_55%,_transparent_100%)] bg-[#150f24] px-6 py-10">
              <Gem className="size-12 text-violet-300" aria-hidden="true" />
            </div>
          }
        />
      )}
      <p className="mt-4 border-b border-border pb-4 text-sm text-muted-foreground">
        {activePreset.description}
      </p>
      <dl className="text-sm">
        {settings.map((s) => {
          const value = isCustom
            ? validatedCustomValue(emulator, s, custom[s.label])
            : graphicsPresetValue(emulator, preset, s);
          const options = isCustom ? customGraphicsOptions(emulator, s) : null;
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
                  value={value}
                  options={options}
                  onChange={(v) => changeCustom(s.label, v)}
                />
              ) : (
                <SettingValue
                  setting={{
                    ...s,
                    value,
                    tone: off
                      ? "off"
                      : value === "Ligado"
                        ? "on"
                        : s.tone === "accent"
                          ? "accent"
                          : "plain",
                  }}
                />
              )}
            </div>
          );
        })}
      </dl>
      {emulator.choice ? (
        <div className="flex flex-col gap-3 border-t border-border pt-4 @min-[640px]:flex-row @min-[640px]:items-center @min-[640px]:gap-5">
          <div className="min-w-0 @min-[640px]:w-40 @min-[640px]:shrink-0">
            <p className="text-sm font-semibold tracking-tight">{emulator.choice.label}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-pretty text-muted-foreground">
              {emulator.choice.descriptions?.[choice] ?? emulator.choice.description}
            </p>
          </div>
          <Segmented
            label={emulator.choice.label}
            options={emulator.choice.options.map((o) => ({ id: o, label: o }))}
            value={choice}
            onChange={changeChoice}
            compact
            className="grid w-full grid-cols-2 @min-[440px]:flex @min-[640px]:min-w-0 @min-[640px]:flex-1"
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
  const [expanded, setExpanded] = useState(false);
  const total = emulator.totalConsoles ?? emulator.consoles.length;
  const many = emulator.consoles.length > 3;
  const visible = expanded ? emulator.consoles : emulator.consoles.slice(0, 12);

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
        {visible.map((c) => {
          const manifestPath = `/images/emulators/console-${c.id}.png`;
          const logoSrc = hasAsset(manifestPath) ? manifestPath : c.src;
          return (
            <li
              key={c.id}
              className={cn("flex items-center", many ? "h-20 justify-center" : "h-20 px-4")}
            >
              {logoSrc ? (
                <Image
                  src={logoSrc}
                  alt={c.name}
                  title={c.name}
                  width={c.width}
                  height={c.height}
                  className="h-auto max-h-full w-auto max-w-full object-contain mix-blend-lighten"
                />
              ) : (
                <span className="text-center text-sm font-semibold tracking-tight">{c.name}</span>
              )}
            </li>
          );
        })}
      </ul>
      {emulator.consoles.length > 12 ? (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-4 text-sm text-muted-foreground transition hover:text-foreground"
        >
          {expanded ? "Mostrar menos" : `Mostrar todos os ${total}`}
        </button>
      ) : null}
    </section>
  );
}
