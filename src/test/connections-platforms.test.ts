import { describe, expect, it } from "vitest";
import { platforms } from "@/components/arena/connections/platform-screen";
import { Route } from "@/routes/conexoes";

const validateSearch = Route.options.validateSearch as unknown as (
  search: Record<string, unknown>,
) => { comfort?: 1; plataforma?: string };

describe("plataformas de Conexões", () => {
  it("tem as 6 plataformas com cor, app e link oficial de download", () => {
    expect(Object.keys(platforms).sort()).toEqual([
      "battle",
      "ea",
      "epic",
      "steam",
      "ubisoft",
      "xbox",
    ]);
    for (const platform of Object.values(platforms)) {
      expect(platform.glow).toMatch(/^\d+ \d+ \d+$/);
      expect(platform.app.length).toBeGreaterThan(0);
      expect(platform.downloadUrl).toMatch(/^https:\/\//);
      expect(platform.emptyText).toContain("aparece aqui");
    }
  });

  it("estados padrão: Steam/Epic conectar, EA/Xbox sem jogos, Battle.net/Ubisoft instalar", () => {
    expect(platforms.steam?.state).toBe("connect");
    expect(platforms.epic?.state).toBe("connect");
    expect(platforms.ea?.state).toBe("empty");
    expect(platforms.xbox?.state).toBe("empty");
    expect(platforms.battle?.state).toBe("install");
    expect(platforms.ubisoft?.state).toBe("install");
  });

  it("?plataforma= só aceita id real (nada de chave do protótipo)", () => {
    expect(validateSearch({ plataforma: "steam" })).toEqual({ plataforma: "steam" });
    expect(validateSearch({ plataforma: " Steam " })).toEqual({ plataforma: "steam" });
    expect(validateSearch({ plataforma: "constructor" })).toEqual({});
    expect(validateSearch({ plataforma: "__proto__" })).toEqual({});
    expect(validateSearch({ plataforma: "toString" })).toEqual({});
    expect(validateSearch({ plataforma: "orkut" })).toEqual({});
    expect(validateSearch({ plataforma: 123 })).toEqual({});
    expect(validateSearch({ comfort: 1, plataforma: "epic" })).toEqual({
      comfort: 1,
      plataforma: "epic",
    });
    expect(validateSearch({ comfort: true })).toEqual({});
  });

  it("estado conectar tem título, botão, nota e login oficial", () => {
    for (const platform of Object.values(platforms).filter((p) => p.state === "connect")) {
      expect(platform.connectTitle).toContain("Conecte sua conta");
      expect(platform.connectLabel).toContain("Conectar");
      expect(platform.connectNote).toContain("sua senha não passa pelo launcher");
      expect(platform.loginUrl).toMatch(/^https:\/\//);
    }
  });
});
