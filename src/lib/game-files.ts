import {
  getValidSession,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
  supabaseConfigured,
  supabaseRest,
} from "./supabase";

/**
 * Arquivos dos jogos no armazenamento do próprio Vyron.
 *
 * O caminho/URL de origem mora só na tabela `game_files` (admin lê e
 * escreve; usuário comum não lê a tabela). Pra baixar, o app pede pra
 * Edge Function `game-download`, que confere o plano no banco e devolve
 * uma URL assinada de vida curta — o link permanente nunca vai pro app.
 * Modelo da função: docs/supabase-edge-game-download.ts.
 */
export type GameFilePlan = "free" | "legacy" | "infinity";

export type GameFileRow = {
  console: string;
  game_id: string;
  title: string;
  storage_bucket: string;
  storage_path: string | null;
  external_url: string | null;
  sha256: string | null;
  size_bytes: number;
  format: string;
  plan: GameFilePlan;
  active: boolean;
};

export type ParsedGameFile = GameFileRow & { line: number };
export type GameFileProblem = { line: number; message: string };
export type ParsedGameFiles = { rows: ParsedGameFile[]; problems: GameFileProblem[] };

export const normalizeTitle = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");

/** Mesmo corte de planos da tela (plans.tsx): Infinity leva o resto. */
const ONLY_INFINITY =
  /^((nintendo )?switch|(nintendo )?wii u$|(nintendo )?3ds$|playstation [45]$|ps[45]$|xbox (one|series)|pc$|windows|steam)/i;
export const inferGameFilePlan = (consoleName: string): GameFilePlan =>
  ONLY_INFINITY.test(consoleName.trim()) ? "infinity" : "legacy";

const FORMATS = new Set([
  "zip", "7z", "rar", "iso", "bin", "cue", "chd", "rvz", "wbfs", "nsp", "xci",
  "pkg", "exe", "msi", "tar", "gz", "xz", "zst",
]);

export function formatOf(pathOrUrl: string, given = ""): string {
  const clean = (given || pathOrUrl.split(/[?#]/)[0] || "")
    .trim()
    .toLowerCase()
    .replace(/^\./, "");
  const ext = clean.includes(".") ? clean.split(".").pop()! : clean;
  return FORMATS.has(ext) ? ext : ext && ext.length <= 8 ? ext : "zip";
}

/** "4194304", "4 MB", "4,1 GB", "700MiB" viram bytes. Sem número: 0. */
export function parseSizeBytes(value: string | number | undefined): number {
  if (typeof value === "number") return Math.max(0, Math.floor(value));
  const match = String(value ?? "")
    .trim()
    .replace(/\s+/g, "")
    .match(/^([\d]+(?:[.,]\d+)?)(b|kb|mb|gb|tb|kib|mib|gib|tib)?$/i);
  if (!match) return 0;
  const amount = Number(match[1]!.replace(",", "."));
  const unit = (match[2] ?? "b").toLowerCase();
  const power = { b: 0, kb: 1, mb: 2, gb: 3, tb: 4, kib: 1, mib: 2, gib: 3, tib: 4 }[unit] ?? 0;
  const base = unit.endsWith("ib") ? 1024 : 1000;
  return Math.round(amount * base ** power);
}

const HEADER_ALIASES: Record<string, string> = {
  console: "console", plataforma: "console", platform: "console", sistema: "console",
  game_id: "game_id", gameid: "game_id", id: "game_id", slug: "game_id",
  title: "title", titulo: "title", nome: "title", jogo: "title", name: "title",
  storage_path: "storage_path", path: "storage_path", caminho: "storage_path",
  arquivo: "storage_path", file: "storage_path", objeto: "storage_path",
  storage_bucket: "storage_bucket", bucket: "storage_bucket",
  url: "external_url", link: "external_url", external_url: "external_url",
  download: "external_url", download_url: "external_url",
  sha256: "sha256", checksum: "sha256", hash: "sha256",
  size: "size_bytes", size_bytes: "size_bytes", tamanho: "size_bytes", bytes: "size_bytes",
  format: "format", formato: "format", extensao: "format",
  plan: "plan", plano: "plan", badge: "plan", selo: "plan",
  active: "active", ativo: "active",
};

function splitLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i]!;
    if (quoted) {
      if (char === '"' && line[i + 1] === '"') { cell += '"'; i++; }
      else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === delimiter) { cells.push(cell.trim()); cell = ""; }
    else cell += char;
  }
  cells.push(cell.trim());
  return cells;
}

const isUrl = (value: string) => /^https:\/\//i.test(value);

function rowFrom(
  fields: Record<string, string>,
  line: number,
  defaultConsole: string,
): ParsedGameFile | GameFileProblem {
  const consoleName = (fields.console || defaultConsole || "").trim();
  const title = (fields.title || "").trim();
  const rawPath = (fields.storage_path || "").trim();
  const rawUrl = (fields.external_url || "").trim();
  // Link colado na coluna de caminho (e vice-versa) se ajeita sozinho.
  const externalUrl = rawUrl || (isUrl(rawPath) ? rawPath : "");
  const storagePath = isUrl(rawPath) ? "" : rawPath.replace(/^\/+/, "");
  if (!consoleName) return { line, message: "sem console" };
  if (!title && !fields.game_id) return { line, message: "sem nome do jogo" };
  if (!storagePath && !externalUrl) return { line, message: "sem caminho nem link" };
  if (externalUrl && !isUrl(externalUrl)) return { line, message: "link precisa ser https://" };
  if (storagePath.includes("..")) return { line, message: "caminho com .. não vale" };
  const sha256 = (fields.sha256 || "").trim().toLowerCase().replace(/^sha256:/, "");
  if (sha256 && !/^[a-f0-9]{64}$/.test(sha256)) return { line, message: "sha256 inválido" };
  const planRaw = normalizeTitle(fields.plan || "");
  const plan: GameFilePlan =
    planRaw === "free" || planRaw === "gratis" ? "free"
    : planRaw === "infinity" ? "infinity"
    : planRaw === "legacy" || planRaw === "stars pack" ? "legacy"
    : inferGameFilePlan(consoleName);
  return {
    line,
    console: consoleName,
    game_id: (fields.game_id || "").trim(),
    title,
    storage_bucket: (fields.storage_bucket || "vyron-games").trim(),
    storage_path: storagePath || null,
    external_url: externalUrl || null,
    sha256: sha256 || null,
    size_bytes: parseSizeBytes(fields.size_bytes),
    format: formatOf(storagePath || externalUrl, fields.format),
    plan,
    active: !/^(0|false|nao|não|off)$/i.test((fields.active || "true").trim()),
  };
}

/**
 * Lê a lista que o dono cola/sobe no painel. Aceita:
 * - CSV/TSV com cabeçalho (console, titulo, caminho/link, sha256, tamanho…)
 * - lista simples, uma linha por jogo: `Nome do jogo | ps2/nome.zip`
 *   ou só o caminho/link (o nome sai do arquivo).
 */
export function parseGameFiles(text: string, defaultConsole = ""): ParsedGameFiles {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  const rows: ParsedGameFile[] = [];
  const problems: GameFileProblem[] = [];
  let headers: string[] | null = null;
  let delimiter = ",";

  lines.forEach((raw, index) => {
    const line = raw.trim();
    if (!line || line.startsWith("#")) return;
    if (!headers) {
      const guess = ["\t", ";", ",", "|"].find((d) => line.includes(d)) ?? ",";
      const cells = splitLine(line, guess).map(
        (cell) => HEADER_ALIASES[normalizeTitle(cell).replace(/\s+/g, "_")] ?? "",
      );
      if (cells.filter(Boolean).length >= 2) {
        headers = cells;
        delimiter = guess;
        return;
      }
      headers = []; // lista simples, sem cabeçalho
    }
    let fields: Record<string, string>;
    if (headers.length) {
      const cells = splitLine(line, delimiter);
      fields = Object.fromEntries(headers.map((h, i) => [h, cells[i] ?? ""]).filter(([h]) => h));
    } else {
      const parts = line.split("|").map((part) => part.trim());
      if (parts.length >= 2) fields = { title: parts[0]!, storage_path: parts[1]!, sha256: parts[2] ?? "", size_bytes: parts[3] ?? "" };
      else {
        const name = line.split(/[?#]/)[0]!.split("/").pop()!.replace(/\.[a-z0-9]+$/i, "");
        fields = { title: name.replace(/[-_]+/g, " "), storage_path: line };
      }
    }
    const row = rowFrom(fields, index + 1, defaultConsole);
    if ("message" in row) problems.push(row);
    else rows.push(row);
  });
  return { rows, problems };
}

export type CatalogGameRef = { id: string; title: string };
export type MatchedGameFiles = {
  matched: ParsedGameFile[];
  unmatched: ParsedGameFile[];
};

/**
 * Vincula cada linha ao jogo do catálogo daquele console: pelo game_id
 * quando veio, senão pelo nome exato (sem acento/caixa). Sem chute:
 * nome parecido mas diferente fica de fora pra o dono conferir.
 */
export function matchGameFiles(
  rows: readonly ParsedGameFile[],
  games: readonly CatalogGameRef[],
  consoleKey: string,
): MatchedGameFiles {
  const byId = new Map(games.map((game) => [game.id, game]));
  const byTitle = new Map<string, CatalogGameRef>();
  for (const game of games) {
    const key = normalizeTitle(game.title);
    if (key && !byTitle.has(key)) byTitle.set(key, game);
  }
  const matched: ParsedGameFile[] = [];
  const unmatched: ParsedGameFile[] = [];
  for (const row of rows) {
    const game = (row.game_id && byId.get(row.game_id)) || byTitle.get(normalizeTitle(row.title));
    if (!game) { unmatched.push(row); continue; }
    matched.push({ ...row, console: consoleKey, game_id: game.id, title: game.title });
  }
  return { matched, unmatched };
}

/** Grava em massa (só a conta admin passa no RLS). Repetir atualiza. */
export async function importGameFiles(rows: readonly GameFileRow[]): Promise<number> {
  if (!rows.length) return 0;
  const session = await getValidSession();
  if (!supabaseConfigured || !session) throw new Error("Entre com a conta admin pra importar.");
  const payload = rows.map((row) => {
    const { line: _line, ...rest } = row as ParsedGameFile;
    return rest;
  });
  for (let i = 0; i < payload.length; i += 200) {
    await supabaseRest("game_files?on_conflict=console,game_id", {
      method: "POST",
      body: payload.slice(i, i + 200),
      prefer: "resolution=merge-duplicates,return=minimal",
    });
  }
  return payload.length;
}

export type ResolvedGameDownload = {
  downloadUrl: string;
  sha256?: string;
  sizeBytes?: number;
  format?: string;
  expiresAt?: string;
};

/**
 * Pede a URL assinada curta pra Edge Function. Ela confere sessão +
 * plano (entitlements) no banco; sem plano, recusa sem vazar caminho.
 */
export async function resolveGameDownload(game: {
  id: string;
  title: string;
  consoleKey?: string;
  console?: string;
  platform?: string;
}): Promise<ResolvedGameDownload> {
  if (!supabaseConfigured) throw new Error("Download ainda não foi ligado no servidor.");
  const session = await getValidSession();
  if (!session) throw new Error("Entre na sua conta pra baixar.");
  const res = await fetch(`${SUPABASE_URL}/functions/v1/game-download`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_ANON_KEY!,
      Authorization: `Bearer ${session.access_token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      console: game.consoleKey || game.console || game.platform || "",
      game_id: game.id,
      title: game.title,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  const url = typeof data.downloadUrl === "string" ? data.downloadUrl
    : typeof data.url === "string" ? data.url : "";
  if (!res.ok || !url) {
    throw new Error(
      typeof data.error === "string" && data.error
        ? data.error
        : res.status === 404
          ? "Este jogo ainda não tem arquivo cadastrado."
          : "Não consegui liberar o download deste jogo.",
    );
  }
  return {
    downloadUrl: url,
    sha256: typeof data.sha256 === "string" ? data.sha256 : undefined,
    sizeBytes: typeof data.sizeBytes === "number" ? data.sizeBytes : undefined,
    format: typeof data.format === "string" ? data.format : undefined,
    expiresAt: typeof data.expiresAt === "string" ? data.expiresAt : undefined,
  };
}
