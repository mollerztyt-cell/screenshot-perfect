import { useEffect, useRef, useState } from "react";
import { Gamepad2, X } from "lucide-react";
import { GameArt, roomArt } from "./living-room";

const INVITE_TTL_MS = 30_000;
const RING = 2 * Math.PI * 28;

/** Dois tons suaves via WebAudio, sem arquivo. */
function useChime() {
  useEffect(() => {
    let ctx: AudioContext | null = null;
    try {
      const AudioCtor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      ctx = new AudioCtor();
      void ctx.resume().catch(() => undefined);
      const start = ctx.currentTime + 0.02;
      for (const [i, freq] of [659.25, 880].entries()) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = start + i * 0.14;
        osc.type = "sine";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.08, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.36);
      }
    } catch {
      // Sem áudio (autoplay bloqueado etc.): o aviso visual continua.
    }
    return () => {
      if (ctx) window.setTimeout(() => void ctx?.close().catch(() => undefined), 600);
    };
  }, []);
}

/**
 * Convite de jogo: a arte do jogo, quem chamou e a resposta. O anel em
 * volta do rosto é o tempo que falta.
 */
export function RoomInvite({
  from,
  roomName,
  game,
  onAccept,
  onDecline,
}: {
  from: string;
  roomName: string;
  game: { id?: string; title: string; cover: string; wideArt?: string };
  onAccept: () => void;
  onDecline: () => void;
}) {
  const [remaining, setRemaining] = useState(INVITE_TTL_MS);
  const [paused, setPaused] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const declineRef = useRef(onDecline);
  declineRef.current = onDecline;
  useChime();

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => setRemaining((ms) => Math.max(0, ms - 100)), 100);
    return () => clearInterval(timer);
  }, [paused]);

  useEffect(() => {
    if (remaining <= 0) declineRef.current();
  }, [remaining]);

  // Esc (e o B do controle) recusa só quando o foco está no convite.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && cardRef.current?.contains(document.activeElement)) {
        declineRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div
      ref={cardRef}
      role="alertdialog"
      aria-label={`Convite de ${from} para ${roomName}`}
      // Pausa só com mouse de verdade: no toque, o mouseenter dispara sem
      // mouseleave depois e o convite nunca expiraria.
      onMouseEnter={() => {
        if (window.matchMedia("(hover: hover)").matches) setPaused(true);
      }}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
      className="mp-invite"
    >
      <div className="mp-invite-art" aria-hidden="true">
        <GameArt art={roomArt(game)} />
      </div>
      <button
        type="button"
        aria-label="Fechar convite"
        onClick={onDecline}
        className="mp-invite-close"
      >
        <X className="size-4" aria-hidden="true" />
      </button>

      <div className="mp-invite-body">
        <div className="mp-invite-who">
          <span className="mp-invite-caller" aria-hidden="true">
            <svg viewBox="0 0 60 60">
              <circle cx="30" cy="30" r="28" />
              <circle
                cx="30"
                cy="30"
                r="28"
                style={{
                  strokeDasharray: RING,
                  strokeDashoffset: RING * (1 - remaining / INVITE_TTL_MS),
                }}
              />
            </svg>
            <span>{from.charAt(0).toUpperCase()}</span>
          </span>
          <div className="min-w-0">
            <p className="mp-invite-from">{from} te chamou pra jogar</p>
            <p className="mp-invite-game">{game.title}</p>
          </div>
        </div>
        <div className="mp-invite-actions">
          <button type="button" onClick={onDecline} className="mp-cta mp-cta-quiet">
            Recusar
          </button>
          <button type="button" data-pad-first onClick={onAccept} className="mp-cta">
            <Gamepad2 className="size-5" aria-hidden="true" />
            Aceitar
          </button>
        </div>
      </div>
    </div>
  );
}
