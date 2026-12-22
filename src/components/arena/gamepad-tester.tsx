"use client";

import { useEffect, useRef, useState } from "react";
import { Bluetooth, Usb, Vibrate } from "lucide-react";
import { cn } from "@/lib/utils";
import { playConnectSound, unlockAudio } from "./controller/connect-sound";
import { ConnectedOverlay } from "./controller/connected-overlay";
import { ControllerDiagram } from "./controller/controller-diagram";
import { ControllerMapping } from "./controller/controller-mapping";
import { PadDiagnostics } from "./controller/pad-diagnostics";
import { DisconnectedNotice } from "./controller/disconnected-notice";
import { padKindLabel, rumble, useGamepads, type PadState } from "./controller/use-gamepads";

const OVERLAY_MS = 2600;
const NOTICE_MS = 5000;

function friendlyPadName(pad: PadState): string {
  if (pad.kind === "playstation") {
    if (/\bVendor:\s*054c\b/i.test(pad.id) && /\bProduct:\s*09cc\b/i.test(pad.id)) return "PS4 Controller";
    if (/dualshock|\bps4\b/i.test(pad.id)) return "PS4 Controller";
    if (/dualsense|\bps5\b/i.test(pad.id)) return "PS5 Controller";
  }
  return padKindLabel[pad.kind];
}

function padTitle(pad: PadState): string {
  const friendly = friendlyPadName(pad);
  if (friendly !== padKindLabel[pad.kind]) return friendly;
  const clean = pad.id
    .replace(/\s*\([^)]*(?:vendor|product)[^)]*\)\s*/gi, " ")
    .replace(/\b(?:vendor|product)\s*:\s*[0-9a-f]+\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  return clean && !/^(wireless controller|xbox)$/i.test(clean) ? clean : friendly;
}

export function GamepadTester() {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [vibrationTest, setVibrationTest] = useState<{ key: string; state: "running" | "complete" | "unavailable" } | null>(null);
  const [celebrating, setCelebrating] = useState<{ pad: PadState; key: number } | null>(null);
  const [lost, setLost] = useState<{ pad: PadState; key: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lostTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const celebratingRef = useRef<typeof celebrating>(null);
  const lostRef = useRef<typeof lost>(null);
  celebratingRef.current = celebrating;
  lostRef.current = lost;

  const closeLost = () => {
    clearTimeout(lostTimer.current);
    setLost(null);
  };

  const pads = useGamepads({
    onConnect: (pad) => {
      clearTimeout(timer.current);
      // Só limpa o aviso/timer se ele era deste controle; o de outro
      // controle continua até o fim do tempo dele.
      if (lostRef.current?.pad.index === pad.index) {
        clearTimeout(lostTimer.current);
        setLost(null);
      }
      setCelebrating({ pad, key: Date.now() });
      void rumble(pad.index);
      playConnectSound();
      timer.current = setTimeout(() => setCelebrating(null), OVERLAY_MS);
    },
    onDisconnect: (pad) => {
      // Desconectar um controle não derruba a celebração do outro.
      if (celebratingRef.current?.pad.index === pad.index) {
        clearTimeout(timer.current);
        setCelebrating(null);
      }
      clearTimeout(lostTimer.current);
      setLost({ pad, key: Date.now() });
      setSelectedIndex((current) => (current === pad.index ? null : current));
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
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold tracking-tight">{pad ? padTitle(pad) : "Controle"}</h1>
            {pad ? (
              <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-emerald-400">
                <span className="size-2 rounded-full bg-emerald-400" aria-hidden="true" />
                Conectado
              </p>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">
                Teste os botões e analógicos em tempo real.
              </p>
            )}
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

        {/* Embaixo do controle: só "Mapear botões" + dropdown Perfil.
            O popup de perfis abre acima do dropdown ao clicar. */}
        <ControllerMapping pad={pad} />

        <PadDiagnostics pad={pad} />
      </section>

      <aside className="pad-device-panel" aria-label="Controles conectados">
        <p className="flex items-center justify-between gap-2 text-sm font-bold">
          Controles
          <span className="pad-device-count font-mono text-xs tabular-nums">{pads.length}</span>
        </p>
        {pads.length === 0 ? (
          <p role="status" className="mt-3 text-xs text-muted-foreground">Nenhum controle conectado</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {pads.map((p) => (
              <li key={p.index}>
                <button
                  type="button"
                  aria-pressed={p.index === pad?.index}
                  data-selected={p.index === pad?.index ? "true" : "false"}
                  onClick={() => setSelectedIndex(p.index)}
                  className="pad-device-row flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs"
                >
                  <span aria-label={`Jogador ${p.index + 1}`} className="pad-player-slot flex size-7 shrink-0 items-center justify-center rounded-md font-bold">
                    {p.index + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{friendlyPadName(p)}</span>
                    <span className="mt-0.5 block text-[10px] text-muted-foreground">Automático</span>
                  </span>
                  <span className="size-1.5 shrink-0 rounded-full bg-emerald-400" aria-hidden="true" />
                  <span className="sr-only">Conectado</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {pad?.canRumble && (
          <div hidden>
            <button type="button" className="pad-vibration-button flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold" onClick={() => void testVibration()} disabled={vibrationTest?.state === "running"}>
              <Vibrate className="size-4" aria-hidden="true" />
              {vibrationState === "running" ? "Testando vibração…" : "Testar vibração"}
            </button>
            {vibrationState === "complete" && <p role="status" className="mt-2 text-xs text-muted-foreground">Comando de vibração concluído.</p>}
            {vibrationState === "unavailable" && <p role="status" className="mt-2 text-xs text-muted-foreground">Vibração não confirmada pelo dispositivo.</p>}
          </div>
        )}
      </aside>
      </div>
    </div>
  );
}
