import { getBigPictureAudioContext } from "@/lib/big-picture-audio";
import { getSettings } from "@/lib/settings";

/**
 * Sons do Big Picture, sintetizados na hora (sem arquivo de áudio).
 * Respeita "Sons da interface" mesmo se quem chama esquecer de conferir.
 */
export type BpSoundName = "move" | "select" | "back" | "section" | "favorite" | "launch";

type Note = {
  freq: number;
  /** Frequência final, quando a nota desliza. */
  to?: number;
  /** Atraso em segundos. */
  at?: number;
  /** Duração em segundos. */
  dur: number;
  gain: number;
  /** Tempo de ataque em segundos. */
  attack?: number;
  type?: OscillatorType;
};

const NOTES: Record<BpSoundName, Note[]> = {
  move: [
    { freq: 620, dur: 0.07, gain: 0.022 },
    { freq: 1240, dur: 0.04, gain: 0.006 },
  ],
  select: [
    { freq: 523.25, dur: 0.14, gain: 0.03 },
    { freq: 783.99, at: 0.06, dur: 0.24, gain: 0.028 },
  ],
  back: [
    { freq: 440, dur: 0.11, gain: 0.026 },
    { freq: 293.66, at: 0.05, dur: 0.18, gain: 0.024 },
  ],
  section: [
    { freq: 330, to: 495, dur: 0.16, gain: 0.022 },
    { freq: 990, at: 0.05, dur: 0.1, gain: 0.006 },
  ],
  favorite: [
    { freq: 783.99, dur: 0.12, gain: 0.02 },
    { freq: 987.77, at: 0.07, dur: 0.14, gain: 0.02 },
    { freq: 1318.51, at: 0.14, dur: 0.3, gain: 0.018 },
  ],
  launch: [
    { freq: 48, to: 96, dur: 1.9, gain: 0.12, attack: 0.5 },
    { freq: 146.83, dur: 2.2, gain: 0.03, attack: 0.35, type: "triangle" },
    { freq: 220, at: 0.25, dur: 2.1, gain: 0.026, attack: 0.35, type: "triangle" },
    { freq: 349.23, at: 0.5, dur: 1.9, gain: 0.02, attack: 0.35, type: "triangle" },
    { freq: 659.25, at: 0.95, dur: 1.6, gain: 0.014, attack: 0.2 },
  ],
};

/** Volume geral: mexa só aqui pra deixar tudo mais alto ou mais baixo. */
const VOLUME = 3.6;

let lastMoveAt = 0;

export function playBpSound(sound: BpSoundName): void {
  try {
    if (!getSettings().interfaceSounds) return;
    // Segurar a direção não pode virar metralhadora.
    if (sound === "move") {
      const now = performance.now();
      if (now - lastMoveAt < 70) return;
      lastMoveAt = now;
    }
    const ctx = getBigPictureAudioContext();
    if (!ctx) return;
    if (ctx.state === "running") {
      schedule(ctx, sound);
      return;
    }
    // Áudio dormindo (controle não conta como gesto): acorda e toca.
    void ctx
      .resume()
      .then(() => schedule(ctx, sound))
      .catch(() => {});
  } catch {
    // Sem áudio, a navegação segue muda.
  }
}

function schedule(ctx: AudioContext, sound: BpSoundName): void {
  const start = ctx.currentTime;
  for (const note of NOTES[sound]) {
    const at = start + (note.at ?? 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = note.type ?? "sine";
    osc.frequency.setValueAtTime(note.freq, at);
    if (note.to) osc.frequency.exponentialRampToValueAtTime(note.to, at + note.dur);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(note.gain * VOLUME, at + (note.attack ?? 0.005));
    gain.gain.exponentialRampToValueAtTime(0.0001, at + note.dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + note.dur + 0.02);
  }
}
