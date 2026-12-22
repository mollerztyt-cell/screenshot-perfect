import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  bigPictureAudioUnlocked,
  resetBigPictureAudioForTests,
  unlockBigPictureAudio,
} from "@/lib/big-picture-audio";

function fakeContext() {
  const source = { buffer: null as unknown, connect: vi.fn(), start: vi.fn() };
  const ctx = {
    state: "suspended",
    sampleRate: 48_000,
    destination: {},
    resume: vi.fn(async () => {
      ctx.state = "running";
    }),
    createBuffer: vi.fn(() => ({})),
    createBufferSource: vi.fn(() => source),
  };
  return { ctx: ctx as unknown as AudioContext, source, resume: ctx.resume };
}

describe("Big Picture audio unlock", () => {
  beforeEach(() => resetBigPictureAudioForTests());

  it("clique no menu retoma o contexto e toca buffer silencioso no gesto", () => {
    const { ctx, source, resume } = fakeContext();
    const primeMedia = vi.fn();
    const ok = unlockBigPictureAudio({ now: 1_000, createContext: () => ctx, primeMedia });
    expect(ok).toBe(true);
    expect(resume).toHaveBeenCalledTimes(1);
    expect(source.connect).toHaveBeenCalledTimes(1);
    expect(source.start).toHaveBeenCalledWith(0);
    expect(primeMedia).toHaveBeenCalledTimes(1);
  });

  it("intro sabe do desbloqueio recente e ele expira", () => {
    const { ctx } = fakeContext();
    expect(bigPictureAudioUnlocked(1_000)).toBe(false);
    unlockBigPictureAudio({ now: 1_000, createContext: () => ctx, primeMedia: () => {} });
    expect(bigPictureAudioUnlocked(1_500)).toBe(true);
    expect(bigPictureAudioUnlocked(21_000)).toBe(true);
    expect(bigPictureAudioUnlocked(21_001)).toBe(false);
  });

  it("sem AudioContext, primer de mídia ainda destrava", () => {
    const ok = unlockBigPictureAudio({
      now: 5_000,
      createContext: () => null,
      primeMedia: () => {},
    });
    expect(ok).toBe(true);
    expect(bigPictureAudioUnlocked(5_100)).toBe(true);
  });
});
