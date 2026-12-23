import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import { assetUrl } from "@/lib/assets";
import {
  ALL_GAMEPLAY,
  armPhoneVideo as arm,
  type Gameplay,
  type PhoneButton,
  type Take,
} from "./phone-gameplay";
import { BEHIND_LAYER, THUMBS_LAYER } from "./thumb-layers";
import "./mobile-page.css";

const HANDS_PHOTO = "/images/mobile-hands-cinematic.webp";

/** Centro do analógico e dos botões, em pontos da tela (614 x 297). */
const STICK = { x: 57, y: 123 };
const BUTTONS: Array<{ label: PhoneButton; x: number; y: number }> = [
  { label: "Y", x: 543, y: 80 },
  { label: "X", x: 501, y: 122 },
  { label: "B", x: 585, y: 122 },
  { label: "A", x: 543, y: 164 },
];
/** Quanto a ponta do polegar direito anda até cada botão. */
const REACH: Record<PhoneButton, { x: number; y: number }> = {
  Y: { x: -5, y: -20 },
  X: { x: -29, y: 5 },
  B: { x: 14, y: 6 },
  A: { x: -5, y: 25 },
};
const STICK_TRAVEL = 21;
const TAP_SECONDS = 0.17;

type Pose = { left: [number, number]; right: [number, number]; press: number };

/* ------------------------------------------------------------------ */
/* Polegares: a foto recortada, dobrando da junta até a ponta           */
/* ------------------------------------------------------------------ */

const VERTEX = `#version 300 es
in vec2 corner; out vec2 at;
void main() { at = vec2(corner.x, 1.0 - corner.y); gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0); }`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D thumbs; uniform vec4 move; uniform float press;
in vec2 at; out vec4 color;
const vec2 size = vec2(820.0, 300.0);
// Acha de que ponto da foto veio este pixel: a base fica, a ponta anda.
vec2 source(vec2 p) {
  bool left = p.x < 410.0;
  vec2 base = left ? vec2(32.0, 235.0) : vec2(780.0, 235.0);
  vec2 tip = left ? vec2(160.0, 55.0) : vec2(652.0, 50.0);
  vec2 shift = left ? move.xy : move.zw;
  vec2 axis = (tip - base) / dot(tip - base, tip - base);
  vec2 q = p;
  for (int i = 0; i < 4; i++) q = p - shift * pow(clamp(dot(q - base, axis), 0.0, 1.15), 2.4);
  return q / size;
}
void main() {
  vec2 p = at * size;
  vec4 thumb = texture(thumbs, source(p));
  float inside = step(101.0, p.x) * step(p.x, 715.0) * step(p.y, 238.0);
  float lift = p.x < 410.0 ? 1.0 : 1.0 - press * 0.7;
  float shade = textureLod(thumbs, source(p - vec2(2.0, 7.0) * lift), 3.2).a * 0.55 * inside;
  color = thumb + vec4(0.0, 0.0, 0.0, shade * (1.0 - thumb.a));
}`;

/** Prepara o desenho; devolve null se a placa de vídeo não deixar. */
function createThumbs(canvas: HTMLCanvasElement, image: HTMLImageElement) {
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: true });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [kind, code] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(kind);
    if (!shader) return null;
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const move = gl.getUniformLocation(program, "move");
  const press = gl.getUniformLocation(program, "press");
  return (pose: Pose) => {
    gl.uniform4f(move, ...pose.left, ...pose.right);
    gl.uniform1f(press, pose.press);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
}

/* ------------------------------------------------------------------ */
/* Vídeo: dois players se revezam, pra troca de trecho não engasgar     */
/* ------------------------------------------------------------------ */

type Reel = { read: () => { take: Take; time: number } | null; stop: () => void };

function startReel(videos: HTMLVideoElement[], gameplay: Gameplay): Reel {
  const { speed, takes } = gameplay;
  let live = 0;
  let index = 0;
  let started = false;
  let armTimer = 0;
  const takeAt = (i: number) => takes[i % takes.length] ?? null;
  const cue = (video: HTMLVideoElement | undefined, take: Take | null) => {
    // Já está no trecho (voltou pro jogo): não busca à toa.
    if (video && take && Math.abs(video.currentTime - take.from) > 0.35) {
      video.currentTime = take.from;
    }
  };
  for (const video of videos) {
    video.muted = true;
    video.dataset["live"] = "";
  }
  // Um player por vez no começo: os dois baixando juntos dividem a rede
  // e o primeiro quadro demora o dobro. O segundo entra quando o
  // primeiro já toca (ou em 1,2s, pros trechos curtos).
  arm(videos[0], gameplay, 0);
  cue(videos[0], takeAt(0));
  const armSecond = () => {
    window.clearTimeout(armTimer);
    arm(videos[1], gameplay, 1);
    cue(videos[1], takeAt(1));
  };
  if (videos[1]?.dataset["armed"]) armSecond();
  else {
    videos[0]?.addEventListener("canplay", armSecond, { once: true });
    armTimer = window.setTimeout(armSecond, 1200);
  }
  // Quadro atual em mãos já toca; esperar dado futuro só atrasava.
  const ready = (video: HTMLVideoElement) => video.readyState >= 2 && !video.seeking;
  // Sem permissão pra tocar, fica a arte do jogo.
  const play = (video: HTMLVideoElement, then: () => void) => {
    video.playbackRate = speed;
    void video.play().then(then, () => undefined);
  };
  return {
    read() {
      const video = videos[live];
      const take = takeAt(index);
      if (!video || !take) return null;
      if (!started) {
        if (!ready(video)) return null;
        started = true;
        play(video, () => (video.dataset["live"] = "on"));
      }
      if (video.currentTime >= take.to) {
        const other = videos[1 - live];
        if (other && ready(other)) {
          // O trecho velho só sai de baixo quando o novo já está pintado.
          video.pause();
          video.dataset["live"] = "under";
          other.dataset["live"] = "on";
          live = 1 - live;
          index += 1;
          const upcoming = takeAt(index + 1);
          play(other, () =>
            requestAnimationFrame(() =>
              requestAnimationFrame(() => {
                video.dataset["live"] = "";
                cue(video, upcoming);
              }),
            ),
          );
          const next = takeAt(index);
          return next && { take: next, time: other.currentTime };
        }
        // O próximo ainda está carregando: segue tocando um pouco em vez
        // de congelar; só segura se demorar demais.
        if (video.currentTime > take.to + 2.5) video.pause();
      }
      return { take, time: video.currentTime };
    },
    stop() {
      // Só pausa e esconde: tirar o `src` jogava fora tudo que já tinha
      // baixado e voltar pro jogo começava do zero.
      window.clearTimeout(armTimer);
      videos[0]?.removeEventListener("canplay", armSecond);
      for (const video of videos) {
        video.pause();
        // Suspende o download em segundo plano; o buffer fica.
        video.preload = "metadata";
        video.dataset["live"] = "";
      }
    },
  };
}

/** Enquadra e clareia a gravação dentro da tela. */
function framing({ look }: Gameplay): CSSProperties {
  return {
    objectPosition: look?.position,
    scale: look?.zoom,
    filter: look?.light ? `brightness(${look.light})` : undefined,
  };
}

/** O que os dedos fazem agora, segundo o trecho que está tocando. */
function handsAt(take: Take, time: number) {
  const stick = take.stick.findLast((step) => step.at <= time + 0.04) ?? take.stick[0];
  const tap = take.taps.find(({ at }) => time >= at - 0.09 && time < at - 0.09 + TAP_SECONDS);
  return { x: stick?.x ?? 0, y: stick?.y ?? 0, button: tap?.button ?? null };
}

function useLivePhone({
  gameplay,
  rig,
  canvas,
  videos,
  controls,
}: {
  gameplay: Gameplay | undefined;
  rig: RefObject<HTMLDivElement | null>;
  canvas: RefObject<HTMLCanvasElement | null>;
  videos: RefObject<HTMLDivElement | null>;
  controls: RefObject<SVGSVGElement | null>;
}) {
  /** Sem WebGL, a foto dos polegares entra parada no lugar. */
  const [still, setStill] = useState(false);
  const gameplayRef = useRef(gameplay);
  const reelRef = useRef<Reel | null>(null);

  useEffect(() => {
    gameplayRef.current = gameplay;
    if (!gameplay) return;
    const players = [
      ...(videos.current?.querySelectorAll<HTMLVideoElement>(
        `video[data-gameplay="${CSS.escape(gameplay.src)}"]`,
      ) ?? []),
    ];
    if (players.length === 0) return;
    const reel = startReel(players, gameplay);
    reelRef.current = reel;
    return () => {
      reelRef.current = null;
      reel.stop();
    };
  }, [gameplay, videos]);

  // Os outros jogos pré-carregam em segundo plano, um por vez e só o
  // primeiro trecho, depois que o jogo da tela já teve a vez. Assim
  // tocar numa capinha já mostra vídeo, sem disputar rede no começo.
  useEffect(() => {
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
    ).connection;
    if (connection?.saveData || connection?.effectiveType?.includes("2g")) return;
    let cancelled = false;
    let timer = 0;
    const queue = ALL_GAMEPLAY.filter((other) => other.src !== gameplayRef.current?.src);
    const next = () => {
      if (cancelled) return;
      const other = queue.shift();
      if (!other) return;
      const player = videos.current?.querySelector<HTMLVideoElement>(
        `video[data-gameplay="${CSS.escape(other.src)}"]`,
      );
      if (!player || player.dataset["armed"]) {
        next();
        return;
      }
      arm(player, other, 0);
      const done = () => {
        // Primeiro quadro em mãos: suspende pra não baixar o arquivo
        // inteiro (o do Warriors tem 160 MB) em segundo plano.
        player.preload = "metadata";
        player.removeEventListener("canplay", done);
        window.clearTimeout(timer);
        timer = window.setTimeout(next, 400);
      };
      player.addEventListener("canplay", done, { once: true });
      timer = window.setTimeout(done, 6000);
    };
    timer = window.setTimeout(next, 900);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [videos]);

  useEffect(() => {
    let frame = 0;
    let alive = true;
    let last = performance.now();
    const pose: Pose = { left: [0, 0], right: [0, 0], press: 0 };
    const image = new window.Image();
    image.src = THUMBS_LAYER;
    const begin = () => {
      const surface = canvas.current;
      if (!alive || !surface) return;
      const draw = createThumbs(surface, image);
      if (!draw) {
        setStill(true);
        return;
      }
      const tick = (now: number) => {
        frame = requestAnimationFrame(tick);
        const step = Math.min(0.05, (now - last) / 1000);
        last = now;
        const playing = reelRef.current?.read();
        // Sem vídeo os dedos só descansam, com um balanço de quem segura.
        const hands = playing
          ? handsAt(playing.take, playing.time)
          : { x: Math.sin(now / 1900) * 0.12, y: Math.sin(now / 1400) * 0.1, button: null };
        const reach = hands.button ? REACH[hands.button] : { x: 0, y: 0 };
        const ease = (from: number, to: number, pace: number) =>
          from + (to - from) * (1 - Math.exp(-step * pace));
        pose.left = [
          ease(pose.left[0], hands.x * STICK_TRAVEL, 13),
          ease(pose.left[1], hands.y * STICK_TRAVEL, 13),
        ];
        const pace = hands.button ? 42 : 15;
        pose.right = [ease(pose.right[0], reach.x, pace), ease(pose.right[1], reach.y, pace)];
        pose.press = ease(pose.press, hands.button ? 1 : 0, pace);
        draw(pose);
        const svg = controls.current;
        svg
          ?.querySelector("[data-knob]")
          ?.setAttribute(
            "transform",
            `translate(${pose.left[0].toFixed(1)} ${pose.left[1].toFixed(1)})`,
          );
        for (const button of svg?.querySelectorAll("[data-button]") ?? []) {
          button.toggleAttribute("data-on", button.getAttribute("data-button") === hands.button);
        }
        // O aparelho acompanha a mão, bem de leve.
        if (rig.current) {
          const tilt = pose.left[0] * 0.011 - pose.press * 0.12;
          const sink = pose.left[1] * 0.05 + pose.press * 1.1;
          rig.current.style.transform = `translate(${(pose.left[0] * 0.07).toFixed(2)}px, ${sink.toFixed(2)}px) rotate(${tilt.toFixed(3)}deg)`;
        }
      };
      frame = requestAnimationFrame(tick);
    };
    image.decode().then(begin, () => alive && setStill(true));
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
    };
  }, [canvas, controls, rig]);

  return still;
}

/* ------------------------------------------------------------------ */
/* A cena                                                               */
/* ------------------------------------------------------------------ */

export type PhoneGame = { id: string; image: string; gameplay?: Gameplay | undefined };

/**
 * A foto das mãos jogando de verdade: o vídeo do jogo na tela e os
 * polegares acompanhando. Sem vídeo fica a arte do jogo; sem jogo, a
 * logo na espera. `children` entra no vão embaixo do celular.
 */
export function PhoneInHands({
  game,
  emptyText,
  chips,
  children,
}: {
  game: PhoneGame | null;
  /** O que o celular diz enquanto não tem jogo na tela. */
  emptyText: string;
  chips?: ReactNode;
  children?: ReactNode;
}) {
  const rig = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const videos = useRef<HTMLDivElement>(null);
  const controls = useRef<SVGSVGElement>(null);
  const gameplay = game?.gameplay;
  const still = useLivePhone({ gameplay, rig, canvas, videos, controls });

  return (
    <div className="cl-photo">
      <div ref={rig} className="cl-rig" aria-hidden="true">
        <img
          src={assetUrl(HANDS_PHOTO)}
          alt=""
          draggable={false}
          fetchPriority="high"
          className="cl-hands"
        />
        <img src={BEHIND_LAYER} alt="" draggable={false} className="cl-layer" />
        <div ref={videos} className="cl-screen">
          {game ? (
            <>
              <img
                key={game.id}
                src={game.image}
                alt=""
                draggable={false}
                fetchPriority="high"
                className="cl-game"
                onError={(event) => {
                  event.currentTarget.style.visibility = "hidden";
                }}
              />
              <svg ref={controls} viewBox="0 0 614 297" className="cl-touch">
                <circle cx={STICK.x} cy={STICK.y} r="51" />
                <circle data-knob="" cx={STICK.x} cy={STICK.y} r="26" />
                {BUTTONS.map(({ label, x, y }) => (
                  <g key={label} data-button={label}>
                    <circle cx={x} cy={y} r="17.5" />
                    <text x={x} y={y + 5.5}>
                      {label}
                    </text>
                  </g>
                ))}
              </svg>
            </>
          ) : (
            <div className="cl-wait">
              <img src={assetUrl("/images/vyron-logo.svg")} alt="" draggable={false} />
              <span>{emptyText}</span>
            </div>
          )}
          {/* Players de todos os jogos ficam montados: trocar de capinha
              não remonta nem perde o que já baixou. Só o da tela toca. */}
          {ALL_GAMEPLAY.map((entry) =>
            ["a", "b"].map((player) => (
              <video
                key={`${entry.src}-${player}`}
                data-gameplay={entry.src}
                muted
                playsInline
                preload="none"
                poster={entry.src === gameplay?.src ? game?.image : undefined}
                tabIndex={-1}
                className="cl-video"
                style={framing(entry)}
              />
            )),
          )}
          <span className="cl-glass" />
        </div>
        <canvas ref={canvas} width={820} height={300} className="cl-layer" />
        {still && <img src={THUMBS_LAYER} alt="" draggable={false} className="cl-layer" />}
      </div>
      {chips}
      {children && <div className="cl-under">{children}</div>}
    </div>
  );
}
