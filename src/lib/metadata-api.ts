import { createServerFn } from "@tanstack/react-start";

/**
 * Completa capa/descrição que faltam, de fontes gratuitas e sem chave:
 * loja da Steam (busca + appdetails) e Wikipédia (resumo + miniatura).
 * Roda no servidor porque a loja da Steam não libera CORS.
 * Só devolve o que achou; quem decide se usa é metadata-fill.ts,
 * que nunca substitui capa/descrição existente ou escolha manual.
 */
export type FetchedMetadata = { cover: string; description: string; source: string };

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null;
const str = (v: unknown): string => (typeof v === "string" ? v.trim() : "");

export function normalizeTitle(title: string): string {
  return title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/['’®™]/g, "").replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}

/** Só aceita resultado com o mesmo título (sem acento/caixa/pontuação). */
export function pickExactMatch<T extends { title: string }>(items: T[], title: string): T | null {
  const wanted = normalizeTitle(title);
  return items.find((item) => normalizeTitle(item.title) === wanted) ?? null;
}

export function parseSteamDetails(json: unknown, app: number): FetchedMetadata {
  if (!isRecord(json)) return { cover: "", description: "", source: "" };
  const entry = json[String(app)];
  if (!isRecord(entry) || entry["success"] !== true || !isRecord(entry["data"]))
    return { cover: "", description: "", source: "" };
  const data = entry["data"];
  const description = str(data["short_description"]).replace(/<[^>]+>/g, "");
  const cover = `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${app}/library_600x900.jpg`;
  return { cover, description, source: description || cover ? "Steam" : "" };
}

export function parseWikipediaSummary(json: unknown): FetchedMetadata {
  if (!isRecord(json)) return { cover: "", description: "", source: "" };
  const description = str(json["extract"]);
  // Miniatura da Wikipédia é paisagem/pequena: não vira capa vertical.
  return { cover: "", description, source: description ? "Wikipédia" : "" };
}

async function fromSteam(title: string): Promise<FetchedMetadata> {
  const search = await fetch(
    `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(title)}&l=portuguese&cc=BR`,
    { headers: { accept: "application/json" } },
  );
  if (!search.ok) return { cover: "", description: "", source: "" };
  const json: unknown = await search.json();
  const items = isRecord(json) && Array.isArray(json["items"])
    ? json["items"].flatMap((item) =>
        isRecord(item) && typeof item["id"] === "number" && str(item["name"])
          ? [{ app: item["id"], title: str(item["name"]) }]
          : [])
    : [];
  const match = pickExactMatch(items, title);
  if (!match) return { cover: "", description: "", source: "" };
  const details = await fetch(
    `https://store.steampowered.com/api/appdetails?appids=${match.app}&l=portuguese&cc=BR&filters=basic`,
    { headers: { accept: "application/json" } },
  );
  if (!details.ok) return { cover: "", description: "", source: "" };
  return parseSteamDetails(await details.json(), match.app);
}

async function fromWikipedia(title: string): Promise<FetchedMetadata> {
  for (const lang of ["pt", "en"]) {
    const response = await fetch(
      `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`,
      { headers: { accept: "application/json" } },
    );
    if (!response.ok) continue;
    const parsed = parseWikipediaSummary(await response.json());
    if (parsed.description) return parsed;
  }
  return { cover: "", description: "", source: "" };
}

export const fetchGameMetadata = createServerFn({ method: "GET" })
  .validator((data: unknown): { title: string } => ({
    title: isRecord(data) ? str(data["title"]).slice(0, 120) : "",
  }))
  .handler(async ({ data }): Promise<FetchedMetadata> => {
    if (data.title.length < 2) return { cover: "", description: "", source: "" };
    try {
      const steam = await fromSteam(data.title);
      if (steam.cover && steam.description) return steam;
      const wiki = await fromWikipedia(data.title).catch(() => ({ cover: "", description: "", source: "" }));
      return {
        cover: steam.cover,
        description: steam.description || wiki.description,
        source: [steam.source, wiki.description && !steam.description ? wiki.source : ""].filter(Boolean).join(" + "),
      };
    } catch {
      return { cover: "", description: "", source: "" };
    }
  });
