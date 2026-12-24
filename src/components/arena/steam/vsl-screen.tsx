import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type Ref,
  type RefObject,
} from "react";
import { ArrowLeft, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { GameArt, type RoomArt } from "@/components/arena/multiplayer/living-room";

/**
 * A VSL passa dentro do monitor do quarto. Quando o vídeo estiver pronto,
 * ponha o link do .mp4 aqui e mais nada: com ele, a prévia muda roda no
 * monitor, a duração aparece e a luz do quarto acompanha as cores do vídeo.
 */
export const VSL_SRC: string = "";

/** Prévia muda no monitor: só o comecinho, em volta. */
const TEASER_SECONDS = 8;
/** Controles somem depois disso sem mexer em nada. */
const IDLE_MS = 2600;

export type VslHandle = {
  /** Do começo e com som. Chame dentro do clique, senão o navegador cala. */
  start: () => void;
};

const clock = (seconds: number) => {
  const whole = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
};

export function VslScreen({
  ref,
  src,
  videoRef,
  art,
  watching,
  shown,
  onPlay,
  onLeave,
  onEnd,
  onNearEnd,
  onAwake,
}: {
  ref: Ref<VslHandle>;
  src: string;
  videoRef: RefObject<HTMLVideoElement | null>;
  /** Fundo da capa do vídeo enquanto ele não tem imagem própria. */
  art: RoomArt | undefined;
  /** As luzes apagaram e o vídeo está passando pra valer. */
  watching: boolean;
  /** O monitor está no vídeo (e não na biblioteca). */
  shown: boolean;
  onPlay: () => void;
  onLeave: () => void;
  onEnd: () => void;
  /** Chegou no fim (ou quase): libera o "Colocar na Steam". */
  onNearEnd?: () => void;
  onAwake: (awake: boolean) => void;
}) {
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [failed, setFailed] = useState(false);
  const [awake, setAwake] = useState(true);
  const bar = useRef<HTMLDivElement>(null);
  const idle = useRef(0);
  const hasVideo = src !== "" && !failed;

  const wake = useCallback(() => {
    setAwake(true);
    window.clearTimeout(idle.current);
    idle.current = window.setTimeout(() => setAwake(false), IDLE_MS);
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      start: () => {
        const video = videoRef.current;
        setTime(0);
        setPaused(false);
        wake();
        if (!video) return;
        video.loop = false;
        video.currentTime = 0;
        video.volume = 1;
        video.removeAttribute("muted");
        video.muted = false;
        setMuted(false);
        // O botão do controle não conta como clique pro navegador: se ele
        // barrar o som, o vídeo passa mudo e o botão de som resolve.
        void video.play().catch(() => {
          video.muted = true;
          setMuted(true);
          return video.play().catch(() => setPaused(true));
        });
      },
    }),
    [videoRef, wake],
  );

  // Fora do vídeo de verdade ele volta a ser só a prévia muda.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || watching) return;
    video.muted = true;
    if (!shown) {
      video.pause();
      return;
    }
    video.currentTime = 0;
    void video.play().catch(() => {});
  }, [watching, shown, videoRef, hasVideo]);

  // Quem deu play fica com a mão na pausa: espaço, Enter e A pausam.
  useEffect(() => {
    if (!watching) return;
    const buttons = bar.current?.querySelectorAll("button");
    (buttons?.[1] ?? buttons?.[0])?.focus({ preventScroll: true });
  }, [watching]);

  // Pausado, os controles ficam. Rodando, somem sozinhos e soltam o foco.
  const controls = watching && (awake || paused || !hasVideo);
  useEffect(() => {
    onAwake(controls);
    if (!controls && bar.current?.contains(document.activeElement)) {
      (document.activeElement as HTMLElement).blur();
    }
  }, [controls, onAwake]);
  useEffect(() => {
    if (!watching) return;
    window.addEventListener("pointermove", wake);
    window.addEventListener("pointerdown", wake);
    window.addEventListener("keydown", wake);
    return () => {
      window.clearTimeout(idle.current);
      window.removeEventListener("pointermove", wake);
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake);
    };
  }, [watching, wake]);

  const toggle = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) void video.play().catch(() => {});
    else video.pause();
  }, [videoRef]);

  useEffect(() => {
    if (!watching) return;
    const onKey = (event: KeyboardEvent) => {
      const on = event.target as HTMLElement | null;
      if (event.key !== " " || on?.closest("button, a, input")) return;
      event.preventDefault();
      toggle();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [watching, toggle]);

  return (
    <section
      className="vs-vsl"
      aria-label="Vídeo do Vyron Steam"
      data-shown={shown ? "" : undefined}
      data-watching={watching ? "" : undefined}
      data-controls={controls ? "" : undefined}
      data-video={hasVideo ? "" : undefined}
      inert={!shown}
    >
      {hasVideo ? (
        <video
          ref={videoRef}
          src={src}
          playsInline
          muted
          preload="metadata"
          disablePictureInPicture
          onClick={() => watching && toggle()}
          onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
          onError={() => setFailed(true)}
          onPlay={() => setPaused(false)}
          onPause={() => setPaused(true)}
          onEnded={() => watching && onEnd()}
          onTimeUpdate={(event) => {
            const video = event.currentTarget;
            if (watching) {
              setTime(video.currentTime);
              const left = video.duration - video.currentTime;
              if (
                Number.isFinite(left) &&
                video.duration > 0 &&
                (left <= 5 || video.currentTime / video.duration >= 0.95)
              ) {
                onNearEnd?.();
              }
            }
            else if (shown && (video.currentTime > TEASER_SECONDS || video.ended)) {
              video.currentTime = 0;
              void video.play().catch(() => {});
            }
          }}
        />
      ) : (
        art && (
          <span className="vs-vsl-art" aria-hidden="true">
            <GameArt key={art.wide ?? art.cover} art={art} />
          </span>
        )
      )}

      <button
        type="button"
        className="vs-vsl-poster"
        onClick={onPlay}
        aria-label="Assistir ao vídeo do Vyron Steam"
        inert={watching}
      >
        <span className="vs-vsl-play">
          <Play className="size-16 fill-current" aria-hidden="true" />
        </span>
        <span className="vs-vsl-title">
          <b>Veja como funciona</b>
          <span>
            Do clique até o jogo na sua biblioteca
            {hasVideo && duration > 0 ? `, em ${clock(duration)}` : ""}
          </span>
        </span>
      </button>

      {watching && !hasVideo && (
        <div className="vs-vsl-soon">
          <b>O vídeo entra aqui</b>
          <span>Quando a VSL estiver pronta, ela passa nesta tela, com som.</span>
        </div>
      )}

      {watching && (
        <div ref={bar} className="vs-vsl-bar">
          <button type="button" className="vs-vsl-back" onClick={onLeave}>
            <ArrowLeft className="size-6" aria-hidden="true" />
            Voltar
          </button>
          {hasVideo && (
            <div className="vs-vsl-line">
              <button
                type="button"
                data-pad-first=""
                aria-label={paused ? "Continuar" : "Pausar"}
                onClick={toggle}
              >
                {paused ? (
                  <Play className="size-7 fill-current" aria-hidden="true" />
                ) : (
                  <Pause className="size-7 fill-current" aria-hidden="true" />
                )}
              </button>
              <input
                type="range"
                aria-label="Posição do vídeo"
                aria-valuetext={`${clock(time)} de ${clock(duration)}`}
                min={0}
                max={duration || 1}
                step={0.1}
                value={Math.min(time, duration || 1)}
                style={{ "--vs-at": `${(time / (duration || 1)) * 100}%` } as CSSProperties}
                onChange={(event) => {
                  const video = videoRef.current;
                  if (!video) return;
                  video.currentTime = Number(event.target.value);
                  setTime(video.currentTime);
                }}
              />
              <span className="tabular-nums">
                {clock(time)} / {clock(duration)}
              </span>
              <button
                type="button"
                aria-label={muted ? "Ligar o som" : "Tirar o som"}
                onClick={() => {
                  const video = videoRef.current;
                  if (!video) return;
                  video.muted = !video.muted;
                  if (!video.muted) {
                    video.volume = 1;
                    video.removeAttribute("muted");
                  }
                  setMuted(video.muted);
                }}
              >
                {muted ? (
                  <VolumeX className="size-7" aria-hidden="true" />
                ) : (
                  <Volume2 className="size-7" aria-hidden="true" />
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/** Quantas vezes por segundo a luz do quarto acompanha o vídeo. */
const GLOW_FPS = 12;

/**
 * As cores do vídeo num quadradinho minúsculo, esticado e borrado pelo CSS:
 * é a luz do monitor na parede e na mesa, mudando com a cena.
 */
export function VslLight({ videoRef }: { videoRef: RefObject<HTMLVideoElement | null> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const paint = ref.current?.getContext("2d", { alpha: false });
    if (!paint) return;
    const id = window.setInterval(() => {
      const video = videoRef.current;
      if (!video || video.readyState < 2) return;
      // Mistura com o quadro anterior, pra luz não piscar em corte seco.
      paint.globalAlpha = 0.35;
      paint.drawImage(video, 0, 0, 32, 18);
    }, 1000 / GLOW_FPS);
    return () => window.clearInterval(id);
  }, [videoRef]);
  return <canvas ref={ref} width={32} height={18} className="mp-art" />;
}
