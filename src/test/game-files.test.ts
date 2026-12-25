import { describe, expect, test } from "bun:test";
import {
  formatOf,
  inferGameFilePlan,
  matchGameFiles,
  parseGameFiles,
  parseSizeBytes,
} from "@/lib/game-files";

const SHA = "a".repeat(64);

describe("arquivos dos jogos", () => {
  test("CSV com cabeçalho em português", () => {
    const { rows, problems } = parseGameFiles(
      `console,titulo,caminho,sha256,tamanho\nPS2,God of War II,ps2/god-of-war-ii.zip,${SHA},4.1 GB\nSWITCH,Mario Kart 8,switch/mk8.nsp,,6.8 GB`,
    );
    expect(problems).toEqual([]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      console: "PS2", title: "God of War II", storage_path: "ps2/god-of-war-ii.zip",
      sha256: SHA, format: "zip", plan: "legacy",
    });
    expect(rows[0]!.size_bytes).toBe(4_100_000_000);
    expect(rows[1]).toMatchObject({ format: "nsp", plan: "infinity" });
  });

  test("lista simples com console padrão e link https", () => {
    const { rows } = parseGameFiles(
      "The Warriors | https://cdn.vyron.com.br/ps2/the-warriors.7z\nps2/bully.zip",
      "PS2",
    );
    expect(rows[0]).toMatchObject({
      console: "PS2", title: "The Warriors", external_url: "https://cdn.vyron.com.br/ps2/the-warriors.7z",
      storage_path: null, format: "7z",
    });
    expect(rows[1]).toMatchObject({ title: "bully", storage_path: "ps2/bully.zip" });
  });

  test("linha ruim vira problema, não importa", () => {
    const { rows, problems } = parseGameFiles(
      "console,titulo,caminho,sha256\nPS2,Sem arquivo,,\nPS2,Hash ruim,ps2/x.zip,abc\nPS2,Ok,ps2/ok.zip,",
    );
    expect(rows.map((row) => row.title)).toEqual(["Ok"]);
    expect(problems.map((problem) => problem.line)).toEqual([2, 3]);
  });

  test("vincula pelo nome exato e pelo game_id, sem chutar parecido", () => {
    const { rows } = parseGameFiles(
      "console,titulo,caminho\nPS2,God of War II,ps2/gow2.zip\nPS2,God of War,ps2/gow.zip",
      "PS2",
    );
    const games = [
      { id: "gow2", title: "God of War II" },
      { id: "gow1", title: "God of War" },
    ];
    const { matched, unmatched } = matchGameFiles(rows, games, "PS2");
    expect(matched.map((row) => row.game_id)).toEqual(["gow2", "gow1"]);
    expect(unmatched).toEqual([]);

    const typo = parseGameFiles("PS2,God of War 2,ps2/gow2.zip", "PS2").rows;
    expect(matchGameFiles(typo, games, "PS2").unmatched).toHaveLength(1);
  });

  test("tamanho, formato e plano", () => {
    expect(parseSizeBytes("700 MiB")).toBe(700 * 1024 ** 2);
    expect(parseSizeBytes("4194304")).toBe(4194304);
    expect(parseSizeBytes("")).toBe(0);
    expect(formatOf("ps2/jogo.ISO?token=1")).toBe("iso");
    expect(inferGameFilePlan("PlayStation 2")).toBe("legacy");
    expect(inferGameFilePlan("Nintendo Switch")).toBe("infinity");
    expect(inferGameFilePlan("PS5")).toBe("infinity");
  });
});
