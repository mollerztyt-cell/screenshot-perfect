import { Link } from "@tanstack/react-router";
import { ChevronsDown, Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { usePrice } from "@/components/arena/access/access";
import { PLANS, planOf, type PlanId } from "@/components/arena/access/plans";
import { CONSOLE_PHOTOS, photoRatio, photoUrl } from "@/components/arena/consoles/console-hardware";
import {
  drawCorridor,
  GATE_Z,
  itemWidth,
  LEGACY_STOPS,
  makeDust,
  placeOf,
  project,
  STEP_Z,
  STOPS,
  type Stop,
  type View,
} from "@/components/arena/store/store-journey-scene";
import { ConsoleCutout } from "@/components/arena/store/store-vyron";
import { playBpSound } from "@/lib/big-picture-sounds";
import { consoles } from "@/lib/data";
import "./store-journey.css";

/**
 * O que vem em cada Vyron, como uma viagem: rolar a página atravessa um
 * corredor de 1977 até hoje, com os consoles acendendo dos dois lados. O
 * Legacy vai até o portal; quem passa por ele está no Infinity.
 */
const IN_LEGACY = consoles.filter((item) => planOf(item.name) === "legacy").length;
const LAST_LEGACY = STOPS[LEGACY_STOPS - 1]?.year ?? 0;
const CREDITS = [...new Set(STOPS.map(({ id }) => CONSOLE_PHOTOS[id]?.credit))].filter(Boolean);

/** Onde a câmera para: com os dois últimos na frente. */
const LOOK_AHEAD = 1.9;
const END = placeOf(STOPS.length - 1).z - LOOK_AHEAD;
/** Altura de página por passo do corredor. */
const PX_PER_Z = 330;
const AUTO_SPEED = 0.95;

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

/** O ano vai virando entre um console e o próximo. Só passa de 2006 depois do portal. */
function yearAt(cam: number): number {
  const ahead = cam + LOOK_AHEAD;
  let year = STOPS.at(-1)?.year ?? 0;
  for (let i = 1; i < STOPS.length; i++) {
    const [from, to] = [STOPS[i - 1], STOPS[i]];
    const [a, b] = [placeOf(i - 1).z, placeOf(i).z];
    if (from && to && ahead < b) {
      year = Math.round(from.year + (to.year - from.year) * clamp((ahead - a) / (b - a)));
      break;
    }
  }
  return cam < GATE_Z - 0.2 ? Math.min(year, LAST_LEGACY) : year;
}

export function PlanJourney({ owned }: { owned: PlanId | null }) {
  const roadRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const yearRef = useRef<HTMLParagraphElement>(null);
  const gateRef = useRef<HTMLDivElement>(null);
  const rangeRef = useRef<HTMLInputElement>(null);
  const items = useRef<(HTMLElement | null)[]>([]);
  /** Guiando sozinho: para no primeiro toque da pessoa. */
  const auto = useRef(false);
  const [riding, setRiding] = useState(false);
  /** Primeiro e último console com foto carregada. */
  const [near, setNear] = useState(0);
  const [beyond, setBeyond] = useState(false);

  const setAuto = useCallback((on: boolean) => {
    auto.current = on;
    setRiding(on);
  }, []);

  /** Leva a página pro ponto do corredor. */
  const goTo = useCallback((cam: number, smooth = true) => {
    const road = roadRef.current;
    const page = road?.closest("main");
    if (!road || !page) return;
    const top =
      road.getBoundingClientRect().top - page.getBoundingClientRect().top + page.scrollTop;
    page.scrollTo({ top: top + cam * PX_PER_Z, behavior: smooth ? "smooth" : "instant" });
  }, []);

  useEffect(() => {
    const road = roadRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const page = road?.closest("main");
    const paint = canvas?.getContext("2d");
    if (!road || !stage || !canvas || !page || !paint) return;

    const view: View = { w: 0, h: 0, cam: 0, speed: 0, lookX: 0, lookY: 0 };
    const look = { x: 0, y: 0 };
    const dust = makeDust();
    let raf = 0;
    let last = 0;
    let passed = -1;
    let crossed = false;
    let seen = false;

    const measure = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      view.w = stage.clientWidth;
      view.h = stage.clientHeight;
      canvas.width = Math.round(view.w * ratio);
      canvas.height = Math.round(view.h * ratio);
      paint.setTransform(ratio, 0, 0, ratio, 0, 0);
      stage.style.setProperty("--jr-w", `${itemWidth(view).toFixed(1)}px`);
    };

    const frame = (time: number) => {
      raf = seen ? requestAnimationFrame(frame) : 0;
      const step = Math.min(50, time - last) / 1000;
      last = time;
      const top = page.getBoundingClientRect().top - road.getBoundingClientRect().top;
      if (auto.current) {
        const next = top / PX_PER_Z + AUTO_SPEED * step;
        page.scrollBy({ top: AUTO_SPEED * step * PX_PER_Z, behavior: "instant" });
        if (next >= END) setAuto(false);
      }
      const target = clamp(top / PX_PER_Z, 0, END);
      const ease = 1 - Math.exp(-step * 9);
      const before = view.cam;
      view.cam += (target - view.cam) * ease;
      view.speed = step > 0 ? (view.cam - before) / step : 0;
      view.lookX += (look.x - view.lookX) * ease * 0.5;
      view.lookY += (look.y - view.lookY) * ease * 0.5;

      drawCorridor(paint, view, dust, step);
      items.current.forEach((node, index) => {
        if (node) place(node, view, index);
      });
      const gate = gateRef.current;
      if (gate) placeGate(gate, view);
      if (yearRef.current) {
        const year = String(yearAt(view.cam));
        if (yearRef.current.textContent !== year) yearRef.current.textContent = year;
      }
      const trip = view.cam / END;
      stage.style.setProperty("--jr-trip", trip.toFixed(4));
      stage.style.setProperty("--jr-start", clamp(1 - view.cam * 1.6).toFixed(3));
      // Perto do portal o ano dá lugar ao aviso.
      const away = GATE_Z - view.cam;
      const hush = away > 0 ? clamp((3.6 - away) / 0.7) : clamp(1 + away * 2);
      stage.style.setProperty("--jr-hush", hush.toFixed(3));
      stage.style.setProperty(
        "--jr-flash",
        clamp(1 - Math.abs(GATE_Z - view.cam) * 2.6).toFixed(3),
      );
      if (rangeRef.current) rangeRef.current.value = String(view.cam);

      // Som: um toque a cada console que passa, e o do portal.
      const now = Math.floor(view.cam / STEP_Z);
      if (now !== passed) {
        if (passed >= 0 && Math.abs(view.speed) > 0.05) playBpSound("move");
        passed = now;
        setNear(now);
      }
      const inside = view.cam > GATE_Z - 0.15;
      if (inside !== crossed) {
        crossed = inside;
        setBeyond(inside);
        playBpSound(inside ? "launch" : "back");
      }
    };

    // Só trabalha com a viagem na tela.
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry?.isIntersecting ?? false;
      if (seen && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
      if (!seen) setAuto(false);
    });
    watch.observe(road);
    const resize = new ResizeObserver(measure);
    resize.observe(stage);
    measure();

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const box = stage.getBoundingClientRect();
      look.x = ((event.clientX - box.left) / box.width) * 2 - 1;
      look.y = ((event.clientY - box.top) / box.height) * 2 - 1;
    };
    const stop = () => {
      if (auto.current) setAuto(false);
    };
    stage.addEventListener("pointermove", onMove);
    page.addEventListener("wheel", stop, { passive: true });
    page.addEventListener("touchstart", stop, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      watch.disconnect();
      resize.disconnect();
      stage.removeEventListener("pointermove", onMove);
      page.removeEventListener("wheel", stop);
      page.removeEventListener("touchstart", stop);
    };
  }, [setAuto]);

  const toggleRide = () => {
    playBpSound("select");
    if (!auto.current && Number(rangeRef.current?.value ?? 0) > END - 0.3) goTo(0, false);
    setAuto(!auto.current);
  };

  return (
    <>
      <section
        ref={roadRef}
        className="jr"
        style={{ "--jr-road": `${Math.round(END * PX_PER_Z)}px` } as CSSProperties}
      >
        <div
          ref={stageRef}
          className="jr-stage"
          data-beyond={beyond || undefined}
          data-moving={near > 0 || undefined}
        >
          <canvas ref={canvasRef} aria-hidden="true" />
          <p ref={yearRef} className="jr-year" aria-hidden="true">
            {STOPS[0]?.year}
          </p>

          <div ref={gateRef} className="jr-gate" aria-hidden="true">
            <b>{owned === "legacy" ? "Seu Legacy vai até aqui" : "O Legacy vai até aqui"}</b>
            <span>{IN_LEGACY} consoles. Siga em frente com o Infinity.</span>
          </div>

          <ul className="jr-world">
            {STOPS.map((stop, index) => (
              <li key={stop.id} ref={(node) => void (items.current[index] = node)}>
                <Machine stop={stop} index={index} load={index >= near - 2 && index <= near + 11} />
              </li>
            ))}
            <li ref={(node) => void (items.current[STOPS.length] = node)}>
              <span className="jr-item jr-next">
                <i />
                <b>O próximo entra aqui</b>
              </span>
            </li>
          </ul>
          <span aria-hidden="true" className="jr-flash" />

          <header className="jr-open">
            <h2 className="ls-h2">Uma viagem de 1977 até hoje</h2>
            <p>Veja até onde vai o Legacy e onde começa o Infinity.</p>
            <button type="button" className="jr-go" onClick={toggleRide}>
              <Play aria-hidden="true" />
              Começar a viagem
            </button>
            <p className="jr-roll">
              ou role a página <ChevronsDown aria-hidden="true" />
            </p>
          </header>

          <div className="jr-panel">
            <div className="jr-map">
              <Track plan="legacy" end={(GATE_Z - 0.4) / END} until={LAST_LEGACY} />
              <Track plan="infinity" end={1} until={STOPS.at(-1)?.year} />
              <div className="jr-drive">
                <span aria-hidden="true" className="jr-here" />
                <input
                  ref={rangeRef}
                  type="range"
                  min={0}
                  max={END}
                  step={STEP_Z}
                  defaultValue={0}
                  aria-label={`Andar pelos anos. O Legacy tem ${LEGACY_STOPS} destes consoles, o Infinity tem todos.`}
                  onInput={(event) => {
                    setAuto(false);
                    goTo(Number(event.currentTarget.value));
                  }}
                />
              </div>
            </div>
            <div className="jr-offers">
              <button type="button" className="jr-ride" onClick={toggleRide}>
                {riding ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
                {riding ? "Parar" : "Ir sozinho"}
              </button>
              <Offer plan="legacy" owned={owned} />
              <Offer plan="infinity" owned={owned} />
            </div>
          </div>
        </div>
      </section>
      <p className="jr-credits">Fotos: Wikimedia Commons. {CREDITS.join("; ")}.</p>
    </>
  );
}

/** Uma linha do mapa: até que ano o plano vai. */
function Track({ plan, end, until }: { plan: PlanId; end: number; until: number | undefined }) {
  const { name, tint } = PLANS[plan];
  return (
    <div
      className="jr-track"
      data-plan={plan}
      style={{ "--jr-tint": tint, "--jr-end": end } as CSSProperties}
    >
      <b>{name}</b>
      <span>
        <i />
        <em>{until}</em>
      </span>
    </div>
  );
}

function Offer({ plan, owned }: { plan: PlanId; owned: PlanId | null }) {
  const { name, tint } = PLANS[plan];
  const price = usePrice(plan);
  const upgrade = usePrice("infinity-upgrade");
  const style = { "--jr-tint": tint } as CSSProperties;
  if (owned === "infinity" || owned === plan) {
    return (
      <span className="jr-offer" data-plan={plan} data-mine="" style={style}>
        {name} é seu
      </span>
    );
  }
  return (
    <Link
      to="/comprar"
      search={{ produto: plan }}
      className="jr-offer"
      data-plan={plan}
      style={style}
    >
      <span>{owned ? "Passar pro Infinity" : `Quero o ${name}`}</span>
      <b>{owned ? upgrade : price}</b>
    </Link>
  );
}

function Machine({ stop, index, load }: { stop: Stop; index: number; load: boolean }) {
  const [broken, setBroken] = useState(false);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (load) setShown(true);
  }, [load]);
  const photo = CONSOLE_PHOTOS[stop.id];
  return (
    <Link
      to="/consoles"
      search={{ console: stop.id }}
      className="jr-item"
      aria-label={`${stop.name}, ${stop.year}. Ver os jogos`}
      style={{ "--jr-size": stop.size ?? 1, "--jr-turn": index % 2 ? -1 : 1 } as CSSProperties}
    >
      {photo && shown && !broken && (
        <ConsoleCutout
          photo={photo}
          src={photoUrl(photo, photoRatio(photo) < 1.1 ? 500 : 960)}
          className="jr-photo"
          onError={() => setBroken(true)}
        />
      )}
      <b>{stop.name}</b>
    </Link>
  );
}

/** Põe um console no lugar dele, visto da câmera. */
function place(node: HTMLElement, view: View, index: number) {
  const spot = placeOf(index);
  const z = spot.z - view.cam;
  if (z < 0.42 || z > 7.5) {
    if (node.style.visibility !== "hidden") node.style.visibility = "hidden";
    return;
  }
  const { x, y, scale } = project(view, spot.side, z);
  const style = node.style;
  style.visibility = "visible";
  style.zIndex = String(Math.round(900 - z * 100));
  style.opacity = (clamp((7.5 - z) / 1.6) * clamp((z - 0.42) / 0.3)).toFixed(3);
  style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
  // Acende conforme a pessoa chega perto.
  style.setProperty("--jr-lit", clamp((4.3 - z) / 1.7, 0.12).toFixed(3));
}

/** O aviso em cima do portal. */
function placeGate(node: HTMLElement, view: View) {
  const z = GATE_Z - view.cam;
  const visible = z > 0.5 && z < 3.4;
  node.style.visibility = visible ? "visible" : "hidden";
  if (!visible) return;
  const { x, y, scale } = project(view, 0, z, -0.3);
  node.style.opacity = (clamp((3.4 - z) / 0.6) * clamp((z - 0.5) / 0.5)).toFixed(3);
  node.style.zIndex = String(Math.round(900 - z * 100));
  node.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
}
