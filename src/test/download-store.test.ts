import { describe, expect, test } from "bun:test";
import {
  DOWNLOAD_GAME_CONSOLE,
  DOWNLOAD_GAME_ID,
  DOWNLOAD_GAME_NAME,
} from "@/lib/download-store";
import { exampleInstalledGames } from "@/lib/installed-games";

describe("download de exemplo", () => {
  test("é um jogo que ainda não está em Meus jogos", () => {
    const installed = exampleInstalledGames();
    expect(installed.map((g) => g.id)).not.toContain(DOWNLOAD_GAME_ID);
    expect(installed.map((g) => g.title)).not.toContain(DOWNLOAD_GAME_NAME);
    expect(DOWNLOAD_GAME_NAME).toBe("God of War II");
    expect(DOWNLOAD_GAME_CONSOLE).toBe("PlayStation 2");
  });
});
