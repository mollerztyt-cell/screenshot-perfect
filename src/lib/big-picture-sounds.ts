import { getBigPictureAudioContext } from "@/lib/big-picture-audio";
import { getSettings } from "@/lib/settings";

// Sons curtos do Big Picture, sintetizados no mesmo AudioContext da
// intro/tick (sem arquivo novo). Respeita "Sons da interface" mesmo se
// quem chama esquecer de conferir.

export type BpSoundName = "move" | "select" | "back" | "section" | "favorite" | "launch";

const TONES: Record<BpSoundName, { freq: number; end?: number; dur: number; gain: number }> = {
  move: { freq: 880, dur: 0.07, gain: 0.018 },
  select: { freq: 660, end: 990, dur: 0.12, gain: 0.025 },
  back: { freq: 520, end: 340, dur: 0.12, gain: 0.022 },
  section: { freq: 740, end: 880, dur: 0.1, gain: 0.02 },
  favorite: { freq: 990, end: 1320, dur: 0.16, gain: 0.025 },
  launch: { freq: 440, end: 880, dur: 0.35, gain: 0.03 },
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
    if (ctx.state !== "running") {
      void ctx.resume().catch(() => {});
      return;
    }
    const tone = TONES[name];
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(tone.freq, ctx.currentTime);
    if (tone.end) osc.frequency.exponentialRampToValueAtTime(tone.end, ctx.currentTime + tone.dur);
    gain.gain.setValueAtTime(tone.gain, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + tone.dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + tone.dur + 0.01);
  } catch {
    // sem áudio, navegação segue muda
  }
}
