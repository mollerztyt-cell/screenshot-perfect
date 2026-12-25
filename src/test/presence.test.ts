import { describe, expect, it } from "vitest";
import { applyPresenceDiff, isPresenceOnline, peopleFromPresenceState } from "@/lib/presence";

const ana = { metas: [{ name: "Ana", tag: "1234", avatar: "https://x.test/a.png" }] };
const bob = { metas: [{ name: "Bob", tag: "9999", avatar: "data:image/png;base64,xx" }] };

describe("presença on-line (Supabase Realtime)", () => {
  it("lê o estado do canal e casa handle com FriendProfile.id", () => {
    const people = peopleFromPresenceState({ "user-1": ana, "user-2": bob });
    expect(people.map((p) => p.handle)).toEqual(["ana#1234", "bob#9999"]);
    expect(people[0]?.avatar).toBe("https://x.test/a.png");
    // Data URL não viaja: foto local não vira presença.
    expect(people[1]?.avatar).toBe("");
  });

  it("várias abas da mesma conta contam uma pessoa só", () => {
    const people = peopleFromPresenceState({
      "user-1": { metas: [...ana.metas, ...ana.metas] },
    });
    expect(people).toHaveLength(1);
  });

  it("diff: quem entra aparece, quem sai some", () => {
    const start = peopleFromPresenceState({ "user-1": ana });
    const joined = applyPresenceDiff(start, { joins: { "user-2": bob }, leaves: {} });
    expect(joined.map((p) => p.handle)).toEqual(["ana#1234", "bob#9999"]);
    const left = applyPresenceDiff(joined, { joins: {}, leaves: { "user-1": ana } });
    expect(left.map((p) => p.handle)).toEqual(["bob#9999"]);
  });

  it("lixo do canal não derruba a tela", () => {
    expect(peopleFromPresenceState(null)).toEqual([]);
    expect(peopleFromPresenceState({ x: { metas: [null] } })).toEqual([]);
    expect(applyPresenceDiff([], undefined)).toEqual([]);
  });
});

describe("match amigo x presença", () => {
  it("casa por userId mesmo com nome/tag diferentes", () => {
    const people = peopleFromPresenceState({ chave: { metas: [{ user_id: "u-9", name: "Outro", tag: "1" }] } });
    const presence = { connected: true, people, onlineHandles: new Set(people.map((p) => p.handle)), onlineUserIds: new Set(people.map((p) => p.userId)) };
    expect(isPresenceOnline(presence, { id: "u-9", userId: "u-9", name: "Pedro", tag: "5773" })).toBe(true);
    expect(isPresenceOnline(presence, { id: "x", name: " outro ", tag: "#1" })).toBe(true);
  });
  it("sair uma aba não derruba outra", () => {
    const start = peopleFromPresenceState({ u: { metas: [{ name: "Ana", tag: "1", device_id: "a" }, { name: "Ana", tag: "1", device_id: "b" }] } });
    const left = applyPresenceDiff(start, { joins: {}, leaves: { u: { metas: [{ name: "Ana", tag: "1", device_id: "a" }] } } });
    expect(left).toHaveLength(1);
  });
});
