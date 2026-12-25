import { describe, expect, it } from "vitest";
import { freeKeyFor } from "@/lib/manual-account";

describe("manual account", () => {
  it("freeKey igual login", async () => {
    expect(await freeKeyFor(" Pessoa@Email.com ")).toMatch(/^Vy1!livre-[a-f0-9]{40}$/);
    expect(await freeKeyFor("pessoa@email.com")).toBe(await freeKeyFor("PESSOA@email.com"));
  });
});
