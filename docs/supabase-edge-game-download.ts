// Template da Edge Function `game-download` (Supabase → Edge Functions).
// Copie pra supabase/functions/game-download/index.ts no projeto do dono
// e faça deploy. Secrets (nunca no app):
//   SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
//   GAME_CDN_SIGNING_SECRET   (opcional, pra assinar external_url do CDN próprio)
//   GAME_FILE_ALLOWED_HOSTS   (opcional, ex.: "cdn.vyron.com.br,arquivos.vyron.com.br")
//
// Fluxo: valida o JWT do usuário, acha o arquivo em game_files pelo
// console+game_id (ou título), confere o plano via RPC tem_plano com o
// token do próprio usuário e só então assina uma URL curta (5 min) do
// bucket privado. O caminho permanente nunca chega ao app.

import { createClient } from "jsr:@supabase/supabase-js@2";

const SIGNED_SECONDS = 300;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return [...new Uint8Array(signature)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (request) => {
  if (request.method !== "POST") return json({ error: "Método não vale." }, 405);
  const authorization = request.headers.get("Authorization") ?? "";
  if (!authorization.startsWith("Bearer ")) return json({ error: "Entre na sua conta pra baixar." }, 401);

  const url = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const asUser = createClient(url, anonKey, { global: { headers: { Authorization: authorization } } });
  const asService = createClient(url, serviceKey);

  const { data: userData, error: userError } = await asUser.auth.getUser();
  if (userError || !userData.user) return json({ error: "Sessão vencida. Entre de novo." }, 401);

  const body = await request.json().catch(() => ({}));
  const consoleKey = String(body.console ?? "").trim();
  const gameId = String(body.game_id ?? "").trim();
  const title = String(body.title ?? "").trim();
  if (!consoleKey || (!gameId && !title)) return json({ error: "Jogo não informado." }, 400);

  let query = asService
    .from("game_files")
    .select("console,game_id,title,storage_bucket,storage_path,external_url,sha256,size_bytes,format,plan")
    .eq("console", consoleKey)
    .eq("active", true);
  query = gameId ? query.eq("game_id", gameId) : query.ilike("title", title);
  const { data: file, error: fileError } = await query.maybeSingle();
  if (fileError) return json({ error: "Não consegui conferir o arquivo." }, 500);
  if (!file) return json({ error: "Este jogo ainda não tem arquivo cadastrado." }, 404);

  // Plano conferido no banco, com a identidade do usuário (não do app).
  const { data: allowed, error: planError } = await asUser.rpc("tem_plano", { plano: file.plan });
  if (planError) return json({ error: "Não consegui conferir seu plano." }, 500);
  if (!allowed) {
    return json(
      { error: file.plan === "infinity" ? "Este jogo é do Vyron Infinity." : "Este jogo é do Vyron Legacy ou Infinity." },
      403,
    );
  }

  const expiresAt = new Date(Date.now() + SIGNED_SECONDS * 1000).toISOString();
  const meta = {
    sha256: file.sha256 ?? undefined,
    sizeBytes: file.size_bytes || undefined,
    format: file.format,
    expiresAt,
  };

  if (file.storage_path) {
    const { data, error } = await asService.storage
      .from(file.storage_bucket || "vyron-games")
      .createSignedUrl(file.storage_path, SIGNED_SECONDS);
    if (error || !data?.signedUrl) return json({ error: "Não consegui assinar o download." }, 500);
    return json({ downloadUrl: data.signedUrl, ...meta });
  }

  // URL externa só do armazenamento do próprio Vyron: host na lista e,
  // se houver segredo, assinatura HMAC curta (?exp=&sig=) pro CDN conferir.
  const external = new URL(file.external_url);
  const allowedHosts = (Deno.env.get("GAME_FILE_ALLOWED_HOSTS") ?? "")
    .split(",").map((host) => host.trim().toLowerCase()).filter(Boolean);
  if (allowedHosts.length && !allowedHosts.includes(external.hostname.toLowerCase())) {
    return json({ error: "Arquivo fora do armazenamento do Vyron." }, 403);
  }
  const secret = Deno.env.get("GAME_CDN_SIGNING_SECRET");
  if (secret) {
    const exp = Math.floor(Date.now() / 1000) + SIGNED_SECONDS;
    const sig = await hmacHex(secret, `${external.pathname}:${exp}`);
    external.searchParams.set("exp", String(exp));
    external.searchParams.set("sig", sig);
  }
  return json({ downloadUrl: external.toString(), ...meta });
});
