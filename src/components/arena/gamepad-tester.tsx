"use client";

import { useEffect, useRef, useState } from "react";
import { Bluetooth, Gamepad2, Usb } from "lucide-react";
import { cn } from "@/lib/utils";
import { playConnectSound, unlockAudio } from "./controller/connect-sound";
import { ConnectedOverlay } from "./controller/connected-overlay";
import { ControllerDiagram } from "./controller/controller-diagram";
import { DisconnectedNotice } from "./controller/disconnected-notice";
import { padKindLabel, rumble, useGamepads, type PadState } from "./controller/use-gamepads";

const OVERLAY_MS = 2600;
const NOTICE_MS = 5000;

export function GamepadTester() {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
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

  const pad = pads.find((p) => p.index === selectedIndex) ?? pads[0];
  const pressed = pad?.values.filter((value) => value > 0.5).length ?? 0;

  return (
    <div className="pad-tester flex min-h-full flex-col lg:flex-row">
      <section className="flex min-w-0 flex-1 flex-col px-6 pt-6 pb-8 lg:px-10">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold tracking-tight">Controle</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Teste os botões e analógicos em tempo real.
            </p>
          </div>
          <p
            role="status"
            className={cn(
              "pad-status flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-semibold",
              pad ? "pad-status-connected" : "pad-status-waiting",
            )}
          >
            <span className="pad-status-dot size-2 rounded-full" aria-hidden="true" />
            {pad ? "Conectado" : "Esperando controle"}
          </p>
        </header>

        <div
          className="pad-test-stage relative mt-8 flex flex-1 flex-col items-center justify-center gap-5 overflow-hidden rounded-2xl px-6 py-8"
          data-connected={pad ? "true" : "false"}
        >
          <div className="pad-stage-visual relative flex w-full max-w-[620px] items-center justify-center">
            <div className="pad-stage-halo" aria-hidden="true" />
            <ControllerDiagram pad={pad} className="relative z-[1] max-w-[600px]" />
          </div>
          <div className="relative z-[1] text-center">
            <p className="text-2xl font-bold text-balance">
              {pad ? "Teste seu controle" : "Aperte um botão do controle"}
            </p>
            {pad ? (
              <p className="mt-1 text-sm text-muted-foreground">{padKindLabel[pad.kind]}</p>
            ) : (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-xs text-muted-foreground">
                <span className="pad-connection-method"><Usb className="size-4" aria-hidden="true" /> Cabo USB</span>
                <span className="text-muted-foreground/60">ou</span>
                <span className="pad-connection-method"><Bluetooth className="size-4" aria-hidden="true" /> Bluetooth</span>
              </div>
            )}
          </div>
          {pad && (
            <div className="pad-live-readout relative z-[1] grid w-full max-w-xl grid-cols-3 divide-x divide-white/10 rounded-xl border border-white/8">
              <div className="px-3 py-2.5 text-center">
                <p className="text-xs text-muted-foreground">Botões ativos</p>
                <p className="mt-1 font-mono text-sm font-semibold tabular-nums">{pressed}</p>
              </div>
              {[{ label: "Analógico E", x: 0, y: 1 }, { label: "Analógico D", x: 2, y: 3 }].map((stick) => (
                <div key={stick.label} className="px-3 py-2.5 text-center">
                  <p className="text-xs text-muted-foreground">{stick.label}</p>
                  <p className="mt-1 font-mono text-xs font-semibold tabular-nums">
                    {pad.axes[stick.x] === undefined ? "—" : pad.axes[stick.x].toFixed(2)} / {pad.axes[stick.y] === undefined ? "—" : pad.axes[stick.y].toFixed(2)}
                  </p>
                </div>
              ))}
            </div>
          )}

          {celebrating && <ConnectedOverlay key={celebrating.key} pad={celebrating.pad} />}
          {lost && <DisconnectedNotice key={lost.key} pad={lost.pad} onClose={closeLost} />}
        </div>
      </section>

      <aside className="pad-device-panel w-full border-t border-border p-5 lg:w-72 lg:shrink-0 lg:border-t-0 lg:border-l">
        <p className="flex items-center justify-between gap-2 text-sm font-bold">
          Controles conectados
          <span className="pad-device-count font-mono text-xs tabular-nums">{pads.length}</span>
        </p>
        {pads.length === 0 ? (
          <div className="pad-device-empty mt-4 flex items-start gap-3 rounded-xl p-3">
            <Gamepad2 className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <div>
              <p className="text-sm font-medium text-foreground/80">Nenhum controle</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Conecte um controle e pressione um botão para detectá-lo.
              </p>
            </div>
          </div>
        ) : (
          <ul className="mt-4 flex flex-col gap-2">
            {pads.map((p) => (
              <li key={p.index}>
                <button
                  type="button"
                  aria-pressed={p.index === pad?.index}
                  data-selected={p.index === pad?.index ? "true" : "false"}
                  onClick={() => setSelectedIndex(p.index)}
                  className="pad-device-row flex w-full items-center gap-3 rounded-xl p-3 text-left text-xs"
                >
                  <span className="pad-player-slot flex size-9 shrink-0 items-center justify-center rounded-lg font-bold">
                    P{p.index + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{padKindLabel[p.kind]}</span>
                    <span className="block truncate text-muted-foreground">{p.id}</span>
                  </span>
                  <span className="size-1.5 shrink-0 rounded-full bg-emerald-400" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  );
}
