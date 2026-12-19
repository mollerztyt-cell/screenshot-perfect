"use client";

import { useEffect, useRef, useState } from "react";
import { Bluetooth, ChevronDown, Gamepad2, Usb, Vibrate } from "lucide-react";
import { cn } from "@/lib/utils";
import { playConnectSound, unlockAudio } from "./controller/connect-sound";
import { ConnectedOverlay } from "./controller/connected-overlay";
import { ControllerDiagram } from "./controller/controller-diagram";
import { PadDiagnostics } from "./controller/pad-diagnostics";
import { DisconnectedNotice } from "./controller/disconnected-notice";
import { padKindLabel, rumble, useGamepads, type PadState } from "./controller/use-gamepads";

const OVERLAY_MS = 2600;
const NOTICE_MS = 5000;

export function GamepadTester() {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [vibrationTest, setVibrationTest] = useState<{ key: string; state: "running" | "complete" | "unavailable" } | null>(null);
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
      void rumble(pad.index);
      playConnectSound();
      timer.current = setTimeout(() => setCelebrating(null), OVERLAY_MS);
    },
    onDisconnect: (pad) => {
      clearTimeout(timer.current);
      clearTimeout(lostTimer.current);
      setCelebrating(null);
      setLost({ pad, key: Date.now() });
      setVibrationTest((current) => current?.key === `${pad.index}:${pad.id}` ? null : current);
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
  const vibrationKey = pad ? `${pad.index}:${pad.id}` : null;
  const vibrationState = vibrationTest?.key === vibrationKey ? vibrationTest?.state : undefined;

  const testVibration = async () => {
    if (!pad?.canRumble || !vibrationKey || vibrationTest?.state === "running") return;
    const key = vibrationKey;
    setVibrationTest({ key, state: "running" });
    const success = await rumble(pad.index, 500);
    setVibrationTest((current) => current?.key === key ? { key, state: success ? "complete" : "unavailable" } : current);
  };

  return (
    <div className="pad-tester min-h-full">
      <div className="pad-tester-layout">
      <section className="flex min-w-0 flex-col">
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
          className="pad-test-stage relative mt-6 flex flex-col items-center justify-center gap-4 overflow-hidden rounded-2xl px-6 py-6"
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
          {celebrating && <ConnectedOverlay key={celebrating.key} pad={celebrating.pad} />}
          {lost && <DisconnectedNotice key={lost.key} pad={lost.pad} onClose={closeLost} />}
        </div>
        <PadDiagnostics pad={pad} />
      </section>

      <aside className="pad-device-panel" aria-label="Controles conectados">
        <p className="flex items-center justify-between gap-2 text-sm font-bold">
          Controles conectados
          <span className="pad-device-count font-mono text-xs tabular-nums">{pads.length}</span>
        </p>
        {pads.length === 0 ? (
          <div className="pad-device-empty mt-4 flex items-start gap-3 rounded-xl p-3">
            <Gamepad2 className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <div className="min-w-0">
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
                    <span className="pad-device-id block text-muted-foreground">{p.id}</span>
                  </span>
                  <span className="size-1.5 shrink-0 rounded-full bg-emerald-400" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {pad?.canRumble && (
          <div className="mt-4">
            <button type="button" className="pad-vibration-button flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold" onClick={() => void testVibration()} disabled={vibrationTest?.state === "running"}>
              <Vibrate className="size-4" aria-hidden="true" />
              {vibrationState === "running" ? "Testando vibração…" : "Testar vibração"}
            </button>
            {vibrationState === "complete" && <p role="status" className="mt-2 text-xs text-muted-foreground">Comando de vibração concluído.</p>}
            {vibrationState === "unavailable" && <p role="status" className="mt-2 text-xs text-muted-foreground">Vibração não confirmada pelo dispositivo.</p>}
          </div>
        )}
        {pads.length === 0 && (
          <details className="pad-connection-help mt-5 rounded-xl border border-white/10 px-3 py-3">
            <summary className="pad-help-summary cursor-pointer text-xs font-semibold text-muted-foreground"><span>Controle não apareceu?</span><ChevronDown className="size-4 shrink-0" aria-hidden="true" /></summary>
            <ul className="mt-3 space-y-2 pl-4 text-xs leading-relaxed text-muted-foreground list-disc">
              <li>Confira se o controle está ligado e pareado no sistema.</li>
              <li>Se usar USB, teste outra porta ou cabo de dados.</li>
              <li>Volte para esta janela e pressione um botão do controle.</li>
            </ul>
          </details>
        )}
      </aside>
      </div>
    </div>
  );
}
