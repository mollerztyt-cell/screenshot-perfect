import { describe, expect, test } from "vitest";
import { normalizeRoomCode, peersFromPresence } from "@/lib/multiplayer-room";

describe("multiplayer-room", () => {
  test("normaliza código", () => {
    expect(normalizeRoomCode(" ab-cd 12 ")).toBe("ABCD12");
  });
  test("lê peers da presença", () => {
    const peers = peersFromPresence({
      a: { metas: [{ name: "Ana#1234", role: "host" }] },
      b: { metas: [{ name: "Bob#5678", role: "guest" }, { name: "Bob#5678", role: "guest" }] },
      c: { metas: [{ name: "Sem papel" }] },
    });
    expect(peers).toEqual([
      { id: "a", name: "Ana#1234", role: "host" },
      { id: "b", name: "Bob#5678", role: "guest" },
    ]);
  });
});
