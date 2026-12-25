import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { playConnectSound, unlockAudio } from "./controller/connect-sound";
import { ControllerMapping } from "./controller/controller-mapping";
import { DisconnectedNotice } from "./controller/disconnected-notice";
import {
  CONSOLE_PADS,
  OWN_LAYOUTS,
  inputLevel,
  ownPadFor,
  padLabels,
  type OwnPad,
} from "./controller/pad-layouts";
import {
  ConnectPanel,
  LegendPanel,
  TestPanel,
  useHoldToSwitch,
  type Brand,
} from "./controller/pad-panels";
import { ConsolePadPhoto, OwnPadPhoto, usePadImage } from "./controller/pad-photo";
import { padKindLabel, rumble, useGamepads, useNativeControllers, type PadState } from "./controller/use-gamepads";

const ARRIVED_MS = 2600;
const NOTICE_MS = 5000;
const OWN = "own";
const SLOTS = [0, 1, 2, 3];
const BRAND_PAD: Record<Brand, OwnPad> = { xbox: "xone", playstation: "ds5", nintendo: "swpro" };
const NONE: ReadonlySet<number> = new Set();

function friendlyPadName(pad: PadState): string {
  if (pad.kind === "playstation") {
    if (/\bVendor:\s*054c\b/i.test(pad.id) && /\bProduct:\s*09cc\b/i.test(pad.id))
      return "PS4 Controller";
    if (/dualshock|\bps4\b/i.test(pad.id)) return "PS4 Controller";
    if (/dualsense|\bps5\b/i.test(pad.id)) return "PS5 Controller";
  }
  return padKindLabel[pad.kind];
}

function padTitle(pad: PadState): string {
  // O navegador chama todo controle de Xbox (e os compatíveis) de "Xbox 360".
  if (pad.kind !== "generic") {
    return friendlyPadName(pad).replace(/^(PS\d) Controller$/, "Controle de $1");
  }
  const clean = pad.id
    .replace(/\s*\([^)]*(?:vendor|product|gamepad)[^)]*\)\s*/gi, " ")
    .replace(/\b(?:vendor|product)\s*:\s*[0-9a-f]+\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  return clean && !/^wireless controller$/i.test(clean) ? clean : padKindLabel[pad.kind];
}

const keyOf = (pad: PadState) => `${pad.index}:${pad.id}`;

export function GamepadTester() {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [view, setView] = useState<string>(OWN);
  const [brand, setBrand] = useState<Brand>("xbox");
  const [hovered, setHovered] = useState<string | null>(null);
  const [tested, setTested] = useState<Record<string, ReadonlySet<number>>>({});
  const [vibrationTest, setVibrationTest] = useState<{
    key: string;
    state: "running" | "complete" | "unavailable";
  } | null>(null);
  const [arrived, setArrived] = useState<{ pad: PadState; key: number } | null>(null);
  const [lost, setLost] = useState<{ pad: PadState; key: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lostTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const arrivedRef = useRef<typeof arrived>(null);
  const lostRef = useRef<typeof lost>(null);
  arrivedRef.current = arrived;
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
      setArrived({ pad, key: Date.now() });
      void rumble(pad.index);
      playConnectSound();
      timer.current = setTimeout(() => setArrived(null), ARRIVED_MS);
    },
    onDisconnect: (pad) => {
      // Desconectar um controle não derruba a chegada do outro.
      if (arrivedRef.current?.pad.index === pad.index) {
        clearTimeout(timer.current);
        setArrived(null);
      }
      clearTimeout(lostTimer.current);
      setLost({ pad, key: Date.now() });
      setSelectedIndex((current) => (current === pad.index ? null : current));
      setVibrationTest((current) => (current?.key === keyOf(pad) ? null : current));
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

  // Marca cada botão já apertado, por controle.
  useEffect(() => {
    setTested((current) => {
      let next = current;
      for (const pad of pads) {
        const key = keyOf(pad);
        const done = next[key] ?? NONE;
        const fresh = pad.values.flatMap((value, index) =>
          value > 0.5 && !done.has(index) ? [index] : [],
        );
        if (fresh.length > 0) next = { ...next, [key]: new Set([...done, ...fresh]) };
      }
      return next;
    });
  }, [pads]);

  // Detectado pelo Windows antes do primeiro botão (Gamepad API).
  const nativePads = useNativeControllers();
  const nativePad = nativePads[0];
  const pad = pads.find((p) => p.index === selectedIndex) ?? pads[0];
  const padKey = pad ? keyOf(pad) : null;
  const machine = CONSOLE_PADS.find((item) => item.id === view);
  const ownPad = pad ? ownPadFor(pad) : nativePad && nativePad.kind !== "generic" ? BRAND_PAD[nativePad.kind] : BRAND_PAD[brand];
  const own = OWN_LAYOUTS[ownPad];
  const labels = padLabels(pad?.kind ?? nativePad?.kind ?? brand, ownPad);

  const open = (id: string) => {
    setHovered(null);
    setView(id);
  };
  useHoldToSwitch(pad, (step) => {
    const ids = [OWN, ...CONSOLE_PADS.map((item) => item.id)];
    open(ids[(ids.indexOf(view) + step + ids.length) % ids.length] ?? OWN);
  });

  const testVibration = async () => {
    if (!pad?.canRumble || !padKey || vibrationTest?.state === "running") return;
    setVibrationTest({ key: padKey, state: "running" });
    const success = await rumble(pad.index, 500);
    setVibrationTest((current) =>
      current?.key === padKey
        ? { key: padKey, state: success ? "complete" : "unavailable" }
        : current,
    );
  };

  return (
    <div className="pd-page">
      <header className="pd-header">
        <div>
          <h1 className="text-[42px] leading-none font-extrabold tracking-[-0.03em]">Controle</h1>
          <p className="mt-2.5 text-sm font-medium text-muted-foreground">
            Teste o seu e veja qual botão é qual em cada console.
          </p>
        </div>
        <ul className="pd-slots" aria-label="Controles conectados">
          {SLOTS.map((slot) => {
            const player = pads.find((item) => item.index === slot);
            const native = !player ? nativePads[slot] : undefined;
            return (
              <li key={slot}>
                <button
                  type="button"
                  disabled={!player}
                  aria-pressed={player ? player.index === pad?.index : native ? true : undefined}
                  aria-label={
                    player
                      ? `Jogador ${slot + 1}: ${padTitle(player)}`
                      : native
                        ? `Jogador ${slot + 1}: ${native.name}, detectado no Windows`
                        : `Jogador ${slot + 1}: sem controle`
                  }
                  onClick={() => setSelectedIndex(slot)}
                >
                  <i aria-hidden="true" />P{slot + 1}
                  {(player || native) && <span>{player ? padTitle(player) : native?.name}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </header>

      <div className="pd-main">
        <section
          className="pd-stage"
          aria-label={machine ? `Controle do ${machine.name}` : "Seu controle"}
          data-waiting={!pad && !nativePad && !machine ? "" : undefined}
          style={{ "--pd-glow": machine?.glow ?? "150 90 255" } as CSSProperties}
        >
          <div key={machine?.id ?? own.photo} className="pd-enter">
            {machine ? (
              <ConsolePadPhoto console={machine} pad={pad} hovered={hovered} onHover={setHovered} />
            ) : (
              <OwnPadPhoto
                layout={own}
                pad={pad}
                label={pad ? `Foto do ${padTitle(pad)}` : "Foto de um controle"}
              />
            )}
          </div>
          <div className="pd-caption">
            {machine ? (
              <>
                <h2>{machine.name}</h2>
                <p>
                  <b>{machine.year}</b> {machine.memory}
                </p>
              </>
            ) : (
              <>
                <h2>{pad ? padTitle(pad) : nativePad ? nativePad.name : "Aperte um botão"}</h2>
                <p>{pad ? "Conectado e respondendo." : nativePad ? "Detectado no Windows. Aperte um botão pra testar." : "O Vyron acha o controle na hora."}</p>
              </>
            )}
          </div>
          {!machine && own.credit && <p className="pd-credit">{own.credit}</p>}
          {arrived && (
            <p key={arrived.key} className="pd-arrived" role="status">
              <i aria-hidden="true" />
              Jogador {arrived.pad.index + 1} entrou
            </p>
          )}
          {lost && <DisconnectedNotice key={lost.key} pad={lost.pad} onClose={closeLost} />}
        </section>

        <aside className="pd-panel">
          <div className="pd-panel-body">
            {machine ? (
              <LegendPanel
                console={machine}
                labels={labels}
                hovered={hovered}
                isOn={(input) => inputLevel(pad, input) > 0.35}
                onHover={setHovered}
              />
            ) : pad && padKey ? (
              <TestPanel
                key={padKey}
                pad={pad}
                labels={labels}
                tested={tested[padKey] ?? NONE}
                onReset={() => setTested((current) => ({ ...current, [padKey]: NONE }))}
                vibration={vibrationTest?.key === padKey ? vibrationTest.state : undefined}
                onVibrate={() => void testVibration()}
              />
            ) : (
              <ConnectPanel brand={brand} onBrand={setBrand} />
            )}
          </div>
          <ControllerMapping pad={pad} fallback={BRAND_PAD[brand]} />
        </aside>
      </div>

      <nav className="pd-shelf" aria-label="Escolher controle">
        <ul>
          <li>
            <ShelfItem
              photo={own.photo}
              name="Seu controle"
              active={!machine}
              onClick={() => open(OWN)}
            />
          </li>
          {CONSOLE_PADS.map((item) => (
            <li key={item.id}>
              <ShelfItem
                photo={item.layout.photo}
                name={item.name}
                active={item.id === view}
                onClick={() => open(item.id)}
              />
            </li>
          ))}
        </ul>
        {pad && (
          <p>
            Segure <kbd>{labels[4]}</kbd> ou <kbd>{labels[5]}</kbd> pra trocar
          </p>
        )}
      </nav>
    </div>
  );
}

function ShelfItem({
  photo,
  name,
  active,
  onClick,
}: {
  photo: string;
  name: string;
  active: boolean;
  onClick: () => void;
}) {
  const src = usePadImage(photo);
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn("pd-shelf-item", active && "pd-shelf-on")}
    >
      <span>{src && <img src={src} alt="" draggable={false} />}</span>
      {name}
    </button>
  );
}
