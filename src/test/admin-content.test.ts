import { describe, expect, it } from "vitest";
import {
  defaultAdminContent,
  getAdminContent,
  publishAdminContent,
  setAdminContent,
  videoUrl,
} from "@/lib/admin-content";

describe("conteúdo do painel admin", () => {
  it("nasce com os 3 vídeos sem link e nenhum aviso", () => {
    expect(defaultAdminContent.videos.map((v) => v.key)).toEqual([
      "vsl-vyron-steam",
      "tutorial-celular",
      "tutorial-multiplayer",
    ]);
    expect(defaultAdminContent.announcement).toBeNull();
    expect(videoUrl(defaultAdminContent, "vsl-vyron-steam")).toBe("");
  });

  it("vídeo fora do ar não entrega link", () => {
    const content = {
      ...defaultAdminContent,
      videos: defaultAdminContent.videos.map((v) =>
        v.key === "vsl-vyron-steam" ? { ...v, url: "https://x/v.mp4", active: false } : v,
      ),
    };
    expect(videoUrl(content, "vsl-vyron-steam")).toBe("");
  });

  it("sem Supabase, publicar salva local e o app lê na hora", async () => {
    const next = {
      ...defaultAdminContent,
      announcement: {
        id: "aviso-geral", title: "Oi", body: "", linkLabel: "", linkHref: "", active: true,
      },
    };
    await expect(publishAdminContent(defaultAdminContent, next)).resolves.toBe("local");
    expect(getAdminContent().announcement?.title).toBe("Oi");
    setAdminContent(defaultAdminContent);
  });
});
