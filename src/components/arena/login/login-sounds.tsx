import { getBigPictureAudioContext } from "@/lib/big-picture-audio";
import { getSettings } from "@/lib/settings";

/** Sons da tela de entrada, feitos na hora (nada pra baixar). */
export type LoginSound = "tv" | "pega" | "encaixa" | "le" | "abre" | "cospe" | "erro" | "vira";

function noise(audio: AudioContext, seconds: number) {
  const buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * seconds), audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  const source = audio.createBufferSource();
  source.buffer = buffer;
  return source;
}

export function playLoginSound(sound: LoginSound) {
  if (!getSettings().interfaceSounds) return;
  const audio = getBigPictureAudioContext();
  // Antes do primeiro clique o navegador segura o som: melhor calar.
  if (!audio || (audio.state !== "running" && sound === "tv")) return;
  void audio.resume().catch(() => undefined);
  const now = audio.currentTime + 0.01;
  const out = audio.createGain();
  out.gain.value = 0.5;
  out.connect(audio.destination);

  const hiss = (
    at: number,
    long: number,
    type: BiquadFilterType,
    from: number,
    to: number,
    level: number,
    q = 1,
  ) => {
    const source = noise(audio, long);
    const filter = audio.createBiquadFilter();
    const gain = audio.createGain();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, now + at);
    filter.frequency.exponentialRampToValueAtTime(to, now + at + long);
    gain.gain.setValueAtTime(level, now + at);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + at + long);
    source.connect(filter).connect(gain).connect(out);
    source.start(now + at);
  };
  const tone = (
    at: number,
    long: number,
    type: OscillatorType,
    from: number,
    to: number,
    level: number,
    attack = 0.004,
  ) => {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, now + at);
    osc.frequency.exponentialRampToValueAtTime(to, now + at + long);
    gain.gain.setValueAtTime(0.0001, now + at);
    gain.gain.exponentialRampToValueAtTime(level, now + at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + at + long);
    osc.connect(gain).connect(out);
    osc.start(now + at);
    osc.stop(now + at + long + 0.02);
  };

  if (sound === "tv") {
    tone(0, 0.16, "sine", 90, 52, 0.3);
    hiss(0.02, 0.5, "highpass", 5200, 7800, 0.05);
  } else if (sound === "pega") {
    hiss(0, 0.5, "bandpass", 420, 1700, 0.75, 0.8);
  } else if (sound === "encaixa") {
    // Plástico raspando no trilho, a trava e o baque.
    hiss(0, 0.09, "bandpass", 2600, 1500, 0.32, 1.4);
    hiss(0.085, 0.03, "highpass", 3200, 2600, 0.75);
    tone(0.085, 0.13, "triangle", 190, 78, 0.65);
    hiss(0.135, 0.022, "highpass", 4200, 3600, 0.4);
  } else if (sound === "vira") {
    hiss(0, 0.2, "bandpass", 700, 2600, 0.45, 0.9);
    tone(0.17, 0.06, "triangle", 420, 300, 0.16);
  } else if (sound === "le") {
    tone(0, 0.045, "square", 1480, 1480, 0.07);
    hiss(0, 0.05, "bandpass", 900, 700, 0.3, 6);
  } else if (sound === "abre") {
    // Acorde quente que sobe: o quarto acende.
    for (const [i, note] of [146.8, 220, 293.7, 370, 440, 587.3].entries()) {
      tone(i * 0.055, 2.1 - i * 0.12, i < 2 ? "triangle" : "sine", note, note, 0.2, 0.12);
    }
    hiss(0, 1.5, "bandpass", 400, 5200, 0.05, 0.7);
  } else if (sound === "cospe") {
    hiss(0, 0.03, "highpass", 3000, 2400, 0.6);
    tone(0, 0.1, "triangle", 120, 240, 0.4);
    hiss(0.03, 0.26, "bandpass", 1700, 600, 0.17, 0.9);
  } else {
    tone(0, 0.13, "square", 196, 185, 0.2);
    tone(0.17, 0.24, "square", 155, 146, 0.22);
  }
}
