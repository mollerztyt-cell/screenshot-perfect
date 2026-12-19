"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { playConnectSound, unlockAudio } from "./controller/connect-sound";
import { ConnectedOverlay } from "./controller/connected-overlay";
import { ControllerDiagram } from "./controller/controller-diagram";
import { DisconnectedNotice } from "./controller/disconnected-notice";
import { padKindLabel, rumble, useGamepads, type PadState } from "./controller/use-gamepads";

const OVERLAY_MS = 2600;
const NOTICE_MS = 5000;

export function GamepadTester() {
  const [celebrating, setCelebrating] = useState<{ pad: PadState; key: number } | null>(null);
  const [lost, setLost] = useState<{ pad: PadState; key: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lostTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const closeLost = () => {
    clearTimeout(lostTimer.current);
    setLost(null);
  };

  const pads = useGamepads({
    onConnect: (pad) => {
      clearTimeout(timer.current);
      setLost((current) => (current?.pad.index === pad.index ? null : current));
      setCelebrating({ pad, key: Date.now() });
      rumble(pad.index);
      playConnectSound();
      timer.current = setTimeout(() => setCelebrating(null), OVERLAY_MS);
    },
    onDisconnect: (pad) => {
      clearTimeout(timer.current);
      clearTimeout(lostTimer.current);
      setCelebrating(null);
      setLost({ pad, key: Date.now() });
      lostTimer.current = setTimeout(() => setLost(null), NOTICE_MS);
    },
  });

  useEffect(() => {
    window.addEventListener("pointerdown", unlockAudio, { once: true });
    window.addEventListener("keydown", unlockAudio, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
      clearTimeout(timer.current);
      clearTimeout(lostTimer.current);
    };
  }, []);

  const pad = pads[0];

  return (
    <div className="dot-grid flex min-h-full flex-col lg:flex-row">
      <section className="flex flex-1 flex-col px-6 pt-6 pb-10 lg:px-10">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold">Controle</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Teste os botões e veja se tudo responde.
            </p>
          </div>
          <p
            className={cn(
              "flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-semibold",
              pad
                ? "border-primary/40 bg-primary/10 text-foreground"
                : "border-border bg-card text-muted-foreground",
            )}
          >
            <span
              className={cn(
                "size-2 rounded-full",
                pad ? "bg-primary" : "animate-pulse bg-destructive",
              )}
              aria-hidden="true"
            />
            {pad ? "Conectado" : "Esperando controle"}
          </p>
        </header>

        <div className="relative mt-8 flex flex-1 flex-col items-center justify-center gap-6 rounded-2xl border border-border bg-card/40 px-6 py-10">
          <ControllerDiagram
            pad={pad}
            className={cn(
              "max-w-xl transition-[filter,opacity] duration-500",
              pad ? "opacity-100" : "opacity-60",
            )}
          />
          <div className="text-center">
            <p className="text-2xl font-bold text-balance">
              {pad ? "Pronto pra jogar" : "Aperte um botão do controle"}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {pad ? padKindLabel[pad.kind] : "Conecte por cabo USB ou Bluetooth."}
            </p>
          </div>

          {celebrating && <ConnectedOverlay key={celebrating.key} pad={celebrating.pad} />}
          {lost && <DisconnectedNotice key={lost.key} pad={lost.pad} onClose={closeLost} />}
        </div>
      </section>

      <aside className="w-full border-t border-border p-5 lg:w-72 lg:border-t-0 lg:border-l">
        <p className="flex items-center justify-between text-sm font-bold">
          Controles conectados
          <span className="font-mono text-xs text-muted-foreground">{pads.length}</span>
        </p>
        {pads.length === 0 ? (
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            Ele aparece aqui depois do primeiro botão.
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-2">
            {pads.map((p) => (
              <li key={p.index} className="flex items-center gap-3 rounded-xl bg-card p-3 text-xs">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary font-bold text-primary-foreground">
                  P{p.index + 1}
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold">{padKindLabel[p.kind]}</span>
                  <span className="block truncate text-muted-foreground">{p.id}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  );
}
