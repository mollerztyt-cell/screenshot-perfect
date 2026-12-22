import { getBigPictureAudioContext } from "@/lib/big-picture-audio";
import { getSettings } from "@/lib/settings";

// Sons curtos do Big Picture, sintetizados no mesmo AudioContext da
// intro/tick (sem arquivo novo). Respeita "Sons da interface" mesmo se
// quem chama esquecer de conferir.

export type BpSoundName = "move" | "select" | "back" | "section" | "favorite" | "launch";

const TONES: Record<BpSoundName, { freq: number; end?: number; dur: number; gain: number }> = {
  move: { freq: 880, dur: 0.09, gain: 0.09 },
  select: { freq: 660, end: 990, dur: 0.14, gain: 0.12 },
  back: { freq: 520, end: 340, dur: 0.14, gain: 0.1 },
  section: { freq: 740, end: 880, dur: 0.12, gain: 0.1 },
  favorite: { freq: 990, end: 1320, dur: 0.18, gain: 0.12 },
  launch: { freq: 440, end: 880, dur: 0.4, gain: 0.16 },
};

let lastMoveAt = 0;

export function playBpSound(name: BpSoundName): void {
  try {
    if (!getSettings().interfaceSounds) return;
    if (name === "move") {
      const now = performance.now();
      if (now - lastMoveAt < 70) return;
      lastMoveAt = now;
    }
    const ctx = getBigPictureAudioContext();
    if (!ctx) return;
    const play = () => {
      const tone = TONES[name];
      const t0 = ctx.currentTime;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(tone.gain, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + tone.dur);
      gain.connect(ctx.destination);
      for (const [mult, level] of [[1, 1], [2, 0.35]] as const) {
        const osc = ctx.createOscillator();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(tone.freq * mult, t0);
        if (tone.end) osc.frequency.exponentialRampToValueAtTime(tone.end * mult, t0 + tone.dur);
        const oscGain = ctx.createGain();
        oscGain.gain.value = level;
        osc.connect(oscGain).connect(gain);
        osc.start(t0);
        osc.stop(t0 + tone.dur + 0.02);
      }
    };
    // Contexto dormindo (controle não conta como gesto): retoma e toca
    // em seguida, em vez de descartar o som em silêncio.
    if (ctx.state !== "running") {
      void ctx.resume().then(play).catch(() => {});
      return;
    }
    play();
  } catch {
    // sem áudio, navegação segue muda
  }
}
