import { Unplug, X } from "lucide-react";
import { padKindLabel, type PadState } from "./use-gamepads";

type Props = { pad: PadState; onClose: () => void };

export function DisconnectedNotice({ pad, onClose }: Props) {
  return (
    <div
      role="alert"
      className="rise-in absolute inset-x-4 top-4 z-20 flex items-center gap-4 rounded-xl border border-destructive/40 bg-background/95 p-4 shadow-2xl backdrop-blur-sm sm:inset-x-auto sm:right-4 sm:w-96"
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-destructive/15 text-destructive">
        <Unplug className="size-5" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold">Controle desconectado</p>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          Jogador {pad.index + 1} · {padKindLabel[pad.kind]}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Verifique o cabo, a bateria ou o Bluetooth.
        </p>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <X className="size-4" aria-hidden="true" />
        <span className="sr-only">Fechar aviso</span>
      </button>
      <span
        className="notice-timer absolute inset-x-0 bottom-0 h-0.5 origin-left rounded-b-xl bg-destructive"
        aria-hidden="true"
      />
    </div>
  );
}
