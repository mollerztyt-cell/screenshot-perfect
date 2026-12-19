import { Check, Gamepad2 } from "lucide-react";
import { padKindLabel, type PadState } from "./use-gamepads";

type Props = { pad: PadState };

export function ConnectedOverlay({ pad }: Props) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="pad-overlay absolute inset-0 z-10 flex flex-col items-center justify-center gap-6 rounded-2xl bg-background/80 backdrop-blur-sm"
    >
      <div className="relative flex size-40 items-center justify-center">
        <span
          className="pad-ripple absolute inset-0 rounded-full border-2 border-primary"
          aria-hidden="true"
        />
        <span
          className="pad-ripple absolute inset-0 rounded-full border-2 border-primary [animation-delay:250ms]"
          aria-hidden="true"
        />
        <span
          className="pad-ripple absolute inset-0 rounded-full border-2 border-primary [animation-delay:500ms]"
          aria-hidden="true"
        />
        <span className="pad-pop relative flex size-24 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_0_60px_var(--color-primary)]">
          <Gamepad2 className="size-11" aria-hidden="true" />
          <span className="pad-check absolute -right-1 -bottom-1 flex size-9 items-center justify-center rounded-full border-4 border-background bg-foreground text-background">
            <Check className="size-4" strokeWidth={3} aria-hidden="true" />
          </span>
        </span>
      </div>
      <div className="rise-in text-center [animation-delay:300ms]">
        <p className="text-xs font-semibold tracking-widest text-primary uppercase">
          Jogador {pad.index + 1}
        </p>
        <p className="mt-1 text-3xl font-bold text-balance">Controle conectado</p>
        <p className="mt-1 text-sm text-muted-foreground">{padKindLabel[pad.kind]}</p>
      </div>
    </div>
  );
}
