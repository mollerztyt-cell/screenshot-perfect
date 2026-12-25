import { describe, expect, it } from "vitest";
import { ADMIN_EMAIL, ADMIN_EMAILS, isAdminEmail } from "@/lib/supabase";

describe("admin emails", () => {
  it("dono principal continua biel e arjun também é admin", () => {
    expect(ADMIN_EMAIL).toBe("bielpxl7@gmail.com");
    expect(ADMIN_EMAILS).toContain("arjun.sharmalakh@gmail.com");
    expect(isAdminEmail("bielpxl7@gmail.com")).toBe(true);
    expect(isAdminEmail(" Arjun.Sharmalakh@Gmail.com ")).toBe(true);
    expect(isAdminEmail("outra@pessoa.com")).toBe(false);
    expect(isAdminEmail(null)).toBe(false);
    expect(isAdminEmail(undefined)).toBe(false);
  });
});
