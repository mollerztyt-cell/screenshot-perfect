import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { playLoginSound } from "./login-sounds";
import { SCENE, SCENE_BACK, SCENE_LED, SCENE_LED_BAD, SCENE_TV } from "./login-scene-back";
import { CARD_FRAMES } from "./login-scene-card";

/**
 * O quarto: TV de tubo, console e o memory card, que é o login.
 * O fundo e cada posição do card são quadros já prontos (render em 3D),
 * num palco de 1920x1080 que encolhe ou cresce com a janela. Por cima
 * vai só o que muda: o nome escrito na etiqueta e o texto da TV.
 */

const W = 1920;
const H = 1080;
const LAST = CARD_FRAMES.length - 1;
const LABEL = { w: 380, h: 191 };
const TV_BOX = { w: 640, h: 440 };

export type CardColor = { id: string; name: string; dot: string; filter: string };
export const CARD_COLORS: readonly CardColor[] = [
  { id: "roxo", name: "Roxo", dot: "#7a2cf0", filter: "none" },
  { id: "azul", name: "Azul", dot: "#1f6df2", filter: "hue-rotate(-52deg) saturate(1.05)" },
  { id: "vermelho", name: "Vermelho", dot: "#e0264f", filter: "hue-rotate(82deg) saturate(1.1)" },
  { id: "verde", name: "Verde", dot: "#1fae6a", filter: "hue-rotate(-128deg) saturate(0.95)" },
  { id: "cristal", name: "Cristal", dot: "#cfd0dc", filter: "saturate(0.12) brightness(1.5)" },
];

export type TvText = { big: string; small?: string; mood?: "normal" | "erro" | "chuvisco" };

export type StageHandle = {
  /** Encaixa o card no console. */
  insert: () => Promise<void>;
  /** O console devolve o card, com a luz vermelha. */
  eject: () => Promise<void>;
  /** A câmera entra na TV. */
  enter: () => Promise<void>;
};

type Point = readonly [number, number];

/** Matriz que deita um retângulo w x h sobre quatro cantos da cena. */
function quad(w: number, h: number, corners: readonly Point[]): string {
  const [a, b, c, d] = corners.map(([x, y]) => [x * W, y * H]) as [
    [number, number],
    [number, number],
    [number, number],
    [number, number],
  ];
  const dx1 = b[0] - c[0];
  const dx2 = d[0] - c[0];
  const dx3 = a[0] - b[0] + c[0] - d[0];
  const dy1 = b[1] - c[1];
  const dy2 = d[1] - c[1];
  const dy3 = a[1] - b[1] + c[1] - d[1];
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / det;
  const k = (dx1 * dy3 - dx3 * dy1) / det;
  const m = [
    (b[0] - a[0] + g * b[0]) / w,
    (b[1] - a[1] + g * b[1]) / w,
    0,
    g / w,
    (d[0] - a[0] + k * d[0]) / h,
    (d[1] - a[1] + k * d[1]) / h,
    0,
    k / h,
    0,
    0,
    1,
    0,
    a[0],
    a[1],
    0,
    1,
  ];
  return `matrix3d(${m.map((n) => n.toFixed(7)).join(",")})`;
}

const TV_MATRIX = quad(TV_BOX.w, TV_BOX.h, SCENE.tv);
const LABEL_MATRIX = SCENE.label.map((corners) => quad(LABEL.w, LABEL.h, corners));
const TV_CENTER: Point = [
  SCENE.tv.reduce((sum, p) => sum + p[0], 0) / 4,
  SCENE.tv.reduce((sum, p) => sum + p[1], 0) / 4,
];
const CARD_CENTER: Point = [0.228, 0.655];

const load = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("cena"));
    image.src = src;
  });

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

type LedMode = "descanso" | "lendo" | "aceso" | "erro";

/** Onde o palco fica na janela: a cena inteira à esquerda (ou em cima). */
function layout(vw: number, vh: number) {
  const narrow = vw < 860 || vw / vh < 1.05;
  if (narrow) {
    const width = Math.min(vw / 0.5, ((vh * 0.5) / 0.86) * (W / H));
    return {
      k: width / W,
      x: vw / 2 - width * 0.265,
      y: -width * 0.024,
      form: width * (0.905 * (H / W) - 0.024),
    };
  }
  const byHeight = (vh * W) / H;
  const width = Math.max(byHeight, Math.min(vw, byHeight * 1.1));
  const form = Math.min(480, Math.max(350, vw * 0.3)) + Math.max(28, vw * 0.06);
  const free = vw - form;
  // Se a cena não cabe ao lado do formulário, centraliza o que importa.
  const x = width * 0.6 > free ? Math.max(free / 2 - width * 0.29, -width * 0.07) : 0;
  return { k: width / W, x, y: (vh - (width * H) / W) * 0.42, form: 0 };
}

export function LoginStage({
  ref,
  label,
  note,
  color,
  tv,
  reading,
  onCard,
}: {
  ref: Ref<StageHandle>;
  /** Escrito a caneta na etiqueta. */
  label: string;
  note: string;
  color: string;
  tv: TvText;
  /** Conferindo a conta: a luz do console pisca. */
  reading: boolean;
  /** Clicou no card: ele vira e volta de outra cor. */
  onCard: () => void;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLParagraphElement>(null);
  const ledRef = useRef<HTMLImageElement>(null);
  const badRef = useRef<HTMLImageElement>(null);
  const tvLightRef = useRef<HTMLImageElement>(null);
  const snowRef = useRef<HTMLCanvasElement>(null);
  const engine = useRef({
    frame: 0,
    drawn: -1,
    sheen: -9,
    run: null as { from: number; to: number; start: number; ms: number; done: () => void } | null,
    led: "descanso" as LedMode,
    ledSince: 0,
    blink: false,
    tv: 0.62,
    tvNow: 0,
    tiltX: 0,
    tiltY: 0,
    aimX: 0,
    aimY: 0,
    calm: 1,
    drop: 0,
    flip: 0,
    images: [] as HTMLImageElement[],
    ready: null as Promise<void> | null,
  });
  const [on, setOn] = useState(false);
  const mood = tv.mood ?? "normal";

  useEffect(() => {
    const e = engine.current;
    if (!reading && e.led !== "lendo") return;
    e.led = reading ? "lendo" : "descanso";
    e.ledSince = performance.now();
  }, [reading]);

  // Tamanho do palco e a câmera acompanhando a janela.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const fit = () => {
      const { k, x, y, form } = layout(stage.clientWidth, stage.clientHeight);
      stage.parentElement?.style.setProperty("--lg-top", `${form}px`);
      stage.style.setProperty("--k", String(k));
      stage.style.setProperty("--x", `${x}px`);
      stage.style.setProperty("--y", `${y}px`);
      stage.style.setProperty("--tvx", `${x + TV_CENTER[0] * W * k}px`);
      stage.style.setProperty("--tvy", `${y + TV_CENTER[1] * H * k}px`);
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(stage);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    const e = engine.current;
    const canvas = canvasRef.current;
    const pen = canvas?.getContext("2d");
    if (!canvas || !pen) return;
    let alive = true;
    let loop = 0;
    const born = performance.now();
    e.ready = Promise.all(CARD_FRAMES.map(load)).then((images) => {
      e.images = images;
    });
    e.ready.catch(() => undefined);
    void load(CARD_FRAMES[0] ?? "").then(
      (first) => {
        if (alive && !e.images.length) e.images = [first];
      },
      () => undefined,
    );
    const open = window.setTimeout(() => {
      setOn(true);
      playLoginSound("tv");
    }, 420);

    const paint = (index: number, sheen: number) => {
      const image = e.images[index] ?? e.images[0];
      if (!image) return;
      pen.globalCompositeOperation = "source-over";
      pen.clearRect(0, 0, canvas.width, canvas.height);
      pen.drawImage(image, 0, 0, canvas.width, canvas.height);
      if (index === 0) {
        // Reflexo que corre no plástico quando o card balança.
        const x = canvas.width * sheen;
        const light = pen.createLinearGradient(x - 130, 0, x + 130, 90);
        light.addColorStop(0, "rgba(214,190,255,0)");
        light.addColorStop(0.45, "rgba(226,208,255,0.2)");
        light.addColorStop(0.55, "rgba(236,222,255,0.2)");
        light.addColorStop(1, "rgba(214,190,255,0)");
        pen.globalCompositeOperation = "source-atop";
        pen.fillStyle = light;
        pen.fillRect(0, 0, canvas.width, canvas.height * 0.93);
      }
      const box = labelRef.current;
      if (box) {
        box.style.transform = LABEL_MATRIX[index] ?? "";
        const cut = (SCENE.cut[index] ?? 0) * 100;
        box.style.clipPath = cut ? `inset(${cut}% 0 0 0)` : "none";
      }
      e.drawn = image === e.images[index] ? index : -1;
      e.sheen = sheen;
    };

    const tick = (now: number) => {
      loop = window.requestAnimationFrame(tick);
      const seconds = (now - born) / 1000;
      const run = e.run;
      if (run) {
        const t = Math.min(1, (now - run.start) / run.ms);
        e.frame = run.from + (run.to - run.from) * t;
        if (t === 1) {
          e.run = null;
          run.done();
        }
      }
      const index = Math.round(e.frame);
      e.calm += ((e.frame > 0.2 ? 0 : 1) - e.calm) * 0.14;
      e.drop += (1 - e.drop) * (seconds > 0.55 ? 0.085 : 0);
      e.tiltX += (e.aimX - e.tiltX) * 0.07;
      e.tiltY += (e.aimY - e.tiltY) * 0.07;
      const sway = Math.sin(seconds * 0.9);
      // De tempos em tempos a luz passa sozinha.
      const pass = ((seconds % 7) / 7) * 5 - 0.6;
      const sheen = pass < 1.6 ? pass : 0.5 + e.tiltX * 0.9;
      if (index !== e.drawn || (index === 0 && Math.abs(sheen - e.sheen) > 0.004)) {
        paint(index, sheen);
      }
      if (cardRef.current) {
        const c = e.calm;
        // Vira de lado, troca a cor escondido e termina a volta.
        const t = e.flip ? Math.min(1, (now - e.flip) / 340) : 1;
        if (t === 1) e.flip = 0;
        const turn = t < 0.5 ? 180 * t : 180 * t - 180;
        cardRef.current.style.transform =
          `perspective(1500px) translate3d(${e.tiltX * 14 * c}px, ${(Math.sin(seconds * 1.25) * 9 + e.tiltY * 8) * c - (1 - e.drop) * 150}px, 0)` +
          ` rotateY(${(e.tiltX * 13 + sway * 2.4) * c + turn}deg) rotateX(${(-e.tiltY * 9 + Math.cos(seconds * 0.7) * 1.4) * c}deg) rotateZ(${sway * 0.7 * c}deg)`;
        cardRef.current.style.opacity = String(Math.min(1, e.drop * 1.6));
      }
      if (cameraRef.current && !e.run) {
        cameraRef.current.style.setProperty("--px", `${-e.tiltX * 7}px`);
        cameraRef.current.style.setProperty("--py", `${-e.tiltY * 5}px`);
      }
      const age = (now - e.ledSince) / 1000;
      let good = 0;
      let bad = 0;
      const inside = index >= LAST - 1;
      if (e.led === "descanso") good = 0.1 + 0.09 * Math.sin(seconds * 1.6);
      else if (e.led === "lendo") {
        const blink = Math.sin(age * 31) + Math.sin(age * 47) > -0.2;
        good = inside ? (blink ? 0.95 : 0.25) : 0.35;
        if (inside && blink && !e.blink) playLoginSound("le");
        e.blink = blink;
      } else if (e.led === "aceso") good = 1;
      else {
        bad = age < 0.9 ? (age % 0.3 < 0.17 ? 1 : 0.15) : Math.max(0, 1 - (age - 0.9) / 1.6);
        if (age > 2.5) e.led = "descanso";
      }
      for (const [light, level] of [
        [ledRef.current, good],
        [badRef.current, bad],
      ] as const) {
        if (!light) continue;
        light.style.opacity = level.toFixed(3);
        // Sem card no console, só o botão acende: a boca ainda está vazia.
        light.style.clipPath = index > LAST - 4 ? "none" : "inset(0 84% 0 0)";
      }
      const flicker = Math.sin(seconds * 41) * 0.012 + Math.sin(seconds * 7.3) * 0.02;
      e.tvNow += (e.tv - e.tvNow) * 0.12;
      if (tvLightRef.current) {
        tvLightRef.current.style.opacity = String(Math.max(0, Math.min(1, e.tvNow + flicker)));
      }
    };
    loop = window.requestAnimationFrame(tick);

    const aim = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      e.aimX = (event.clientX / window.innerWidth) * 2 - 1;
      e.aimY = (event.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", aim);
    return () => {
      alive = false;
      window.clearTimeout(open);
      window.cancelAnimationFrame(loop);
      window.removeEventListener("pointermove", aim);
    };
  }, []);

  // A luz da TV só existe com ela ligada.
  useEffect(() => {
    engine.current.tv = on ? (mood === "chuvisco" ? 0.4 : 0.62) : 0;
  }, [on, mood]);

  // Chuvisco: só desenha quando está sem sinal.
  useEffect(() => {
    const pen = snowRef.current?.getContext("2d");
    if (mood !== "chuvisco" || !pen) return;
    const { width, height } = pen.canvas;
    const image = pen.createImageData(width, height);
    const timer = window.setInterval(() => {
      for (let i = 0; i < image.data.length; i += 4) {
        const v = Math.random() * 255;
        image.data[i] = v * 0.86;
        image.data[i + 1] = v * 0.8;
        image.data[i + 2] = v;
        image.data[i + 3] = 150;
      }
      pen.putImageData(image, 0, 0);
    }, 50);
    return () => window.clearInterval(timer);
  }, [mood]);

  // Nome comprido encolhe até caber na etiqueta.
  useEffect(() => {
    const name = nameRef.current;
    if (!name) return;
    name.style.fontSize = "";
    const room = LABEL.w - 40;
    if (name.scrollWidth > room) {
      name.style.fontSize = `${Math.max(26, (74 * room) / name.scrollWidth)}px`;
    }
  }, [label]);

  useImperativeHandle(ref, () => {
    const play = async (to: number, ms: number) => {
      const e = engine.current;
      await e.ready?.catch(() => undefined);
      await new Promise<void>((done) => {
        e.run?.done();
        e.run = { from: e.frame, to, start: performance.now(), ms, done };
      });
    };
    const light = (mode: LedMode) => {
      engine.current.led = mode;
      engine.current.ledSince = performance.now();
    };
    return {
      insert: async () => {
        playLoginSound("pega");
        window.setTimeout(() => playLoginSound("encaixa"), 690);
        await play(LAST, 860);
        cameraRef.current?.animate(
          [
            { translate: "0 0" },
            { translate: "0 3px" },
            { translate: "0 -1.5px" },
            { translate: "0 0" },
          ],
          { duration: 170 },
        );
      },
      eject: async () => {
        light("erro");
        playLoginSound("erro");
        await wait(180);
        playLoginSound("cospe");
        await play(0, 620);
      },
      enter: async () => {
        light("aceso");
        engine.current.tv = 1;
        playLoginSound("abre");
        await wait(1050);
        const stage = stageRef.current;
        if (!stage) return;
        const { k } = layout(stage.clientWidth, stage.clientHeight);
        // Até o vidro da TV cobrir a janela inteira.
        const zoom = Math.max(
          stage.clientWidth / (0.27 * W * k),
          stage.clientHeight / (0.33 * H * k),
        );
        stage.style.setProperty("--zoom", String(zoom * 1.9));
        stage.dataset["enter"] = "";
        await wait(1000);
      },
    };
  }, []);

  return (
    <div ref={stageRef} className="lg-stage" data-on={on || undefined} aria-hidden="true">
      <div ref={cameraRef} className="lg-camera">
        <div className="lg-world">
          <img src={SCENE_BACK} alt="" draggable={false} />
          <div className="lg-tv-glow" data-mood={mood}>
            <img ref={tvLightRef} src={SCENE_TV} alt="" draggable={false} />
          </div>
          <div
            className="lg-tv"
            data-mood={mood}
            style={{ width: TV_BOX.w, height: TV_BOX.h, transform: TV_MATRIX }}
          >
            <canvas ref={snowRef} width={128} height={88} />
            <span>AV 1</span>
            <p key={tv.big}>
              {tv.big}
              {tv.small && <small>{tv.small}</small>}
            </p>
          </div>
          <div
            ref={cardRef}
            className="lg-card"
            style={{ transformOrigin: `${CARD_CENTER[0] * W}px ${CARD_CENTER[1] * H}px` }}
          >
            <canvas
              ref={canvasRef}
              width={SCENE.card.w}
              height={SCENE.card.h}
              style={{
                left: SCENE.card.x * W,
                top: SCENE.card.y * H,
                width: SCENE.card.sw * W,
                height: SCENE.card.sh * H,
                filter: CARD_COLORS.find((c) => c.id === color)?.filter,
              }}
              onClick={() => {
                const e = engine.current;
                if (e.frame > 0 || e.flip) return;
                e.flip = performance.now();
                playLoginSound("vira");
                window.setTimeout(onCard, 170);
              }}
            />
            <div ref={labelRef} className="lg-label" style={{ width: LABEL.w, height: LABEL.h }}>
              <p ref={nameRef}>
                {[...label].map((letter, i) => (
                  <span key={`${i}${letter}`}>{letter}</span>
                ))}
              </p>
              {note && <small>{note}</small>}
            </div>
          </div>
          <img ref={ledRef} className="lg-led" src={SCENE_LED} alt="" draggable={false} />
          <img ref={badRef} className="lg-led" src={SCENE_LED_BAD} alt="" draggable={false} />
        </div>
      </div>
      <div className="lg-shade" />
    </div>
  );
}
