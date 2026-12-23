import type { CSSProperties } from "react";
import { EMULATOR_ICONS } from "@/components/arena/emulators/emulator-icons";
import {
  ConsoleFigures,
  ConsoleMark,
  isCollection,
  stageConsole,
  type StageConsole,
} from "@/components/arena/emulators/emulator-stage";
import { ToastButton } from "@/components/arena/toast-button";
import type { Emulator } from "@/lib/emulators";
import { cn } from "@/lib/utils";

const windowsOnly = "Disponível no app Windows";

export function EmulatorHero({
  emulator,
  current,
  picked,
  onPick,
  installed,
  progress,
  onInstall,
  onUninstall,
}: {
  emulator: Emulator;
  /** Console que manda na luz e nos jogos. */
  current: StageConsole;
  /** Console que a pessoa escolheu, se escolheu. */
  picked: StageConsole | null;
  onPick: (key: string) => void;
  installed: boolean;
  /** 0 a 100 enquanto baixa. */
  progress: number | undefined;
  onInstall: () => void;
  onUninstall: () => void;
}) {
  const collection = isCollection(emulator);
  const consoles = collection ? [] : emulator.consoles.map(stageConsole);
  const downloading = progress !== undefined;

  return (
    <section
      className="em-hero"
      style={{ "--em-tint": current.tint } as CSSProperties}
      aria-label={emulator.name}
    >
      <span aria-hidden="true" className="em-floor" />
      <ConsoleFigures
        key={`${emulator.id}-${picked?.key ?? ""}`}
        emulator={emulator}
        picked={picked}
        sharp
        className="em-stage"
      />

      <div key={emulator.id} className="em-info">
        <div className="flex items-center gap-4">
          <img
            src={EMULATOR_ICONS[emulator.id]}
            alt=""
            draggable={false}
            className="size-14 shrink-0 object-contain"
          />
          <h2 className="em-name">{emulator.name}</h2>
        </div>

        <div className="em-plays">
          <p className="text-sm font-semibold text-white/75">
            {collection
              ? `Abre os jogos de ${emulator.totalConsoles ?? emulator.consoles.length} consoles antigos`
              : "Abre os jogos de"}
          </p>
          {consoles.length === 1 && <ConsoleMark item={current} className="em-mark" />}
          {consoles.length > 1 && (
            <ul className="em-marks">
              {consoles.map((item) => (
                <li key={item.key}>
                  <button
                    type="button"
                    aria-pressed={item.key === current.key}
                    onClick={() => onPick(item.key)}
                    className="em-mark-button"
                  >
                    {item.title}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {installed ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <ToastButton
              message={windowsOnly}
              description={`Abrir o ${emulator.name} pelo Vyron chega com o app Windows.`}
              className="em-button em-button-main"
            >
              Abrir
            </ToastButton>
            <ToastButton
              message={windowsOnly}
              description="A pasta do emulador abre pelo app Windows."
              className="em-button em-button-soft"
            >
              Abrir pasta
            </ToastButton>
            <button type="button" onClick={onUninstall} className="em-button em-button-plain">
              Desinstalar
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-start gap-3">
            <button
              type="button"
              onClick={onInstall}
              aria-disabled={downloading || undefined}
              className={cn("em-button em-button-main", downloading && "em-button-busy")}
              style={downloading ? ({ "--em-done": `${progress}%` } as CSSProperties) : undefined}
            >
              {downloading ? (
                <span className="tabular-nums">Baixando {Math.round(progress)}%</span>
              ) : (
                <>
                  Instalar <span className="font-semibold opacity-55">{emulator.size}</span>
                </>
              )}
            </button>
            <p className="text-[13px] text-pretty text-white/70">
              Nem precisa: ele baixa sozinho quando você abrir um jogo.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
