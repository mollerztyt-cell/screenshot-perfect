import { beforeEach, describe, expect, it } from "vitest";
import { peekBigPictureIntro, preloadBigPictureIntro } from "@/lib/big-picture-intro";
import { updateSettings } from "@/lib/settings";

describe("Intro do Big Picture (preload)", () => {
  beforeEach(() => window.localStorage.clear());

  it("desligada nas Configurações não pré-carrega o vídeo", () => {
    updateSettings({ bigPictureIntro: false });
    expect(preloadBigPictureIntro()).toBe(false);
    expect(peekBigPictureIntro()).toBeNull();
  });
});
