/**
 * Cliente mínimo do Supabase (Auth + PostgREST) sem dependência nova.
 *
 * Segurança: aqui só entra a chave pública (anon/publishable). Quem
 * protege os dados é o RLS do banco (supabase/schema.sql): escrita e
 * leitura sensível só pras contas registradas em `admin_accounts`.
 * NUNCA ponha service_role no app — ela ignora o RLS.
 *
 * Variáveis (Lovable/deploy e .env local):
 *   VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_VYRON_ADMIN_EMAIL
 */
export const SUPABASE_URL = (
  (import.meta.env["VITE_SUPABASE_URL"] as string | undefined) ??
  "https://fybtwozexbzzavltmnix.supabase.co"
).replace(/\/$/, "");
export const SUPABASE_ANON_KEY =
  (import.meta.env["VITE_SUPABASE_ANON_KEY"] as string | undefined) ??
  "sb_publishable_TXQS-MDwLwP0SmS70vry0A_DZ8Gvdt_";
// Fixos de propósito: variável antiga no deploy não pode trocar os admins.
// ADMIN_EMAIL é o dono principal (único com senha manual separada em
// /admin); ADMIN_EMAILS são todos que podem abrir o painel.
export const ADMIN_EMAIL = "bielpxl7@gmail.com";
export const ADMIN_EMAILS = [ADMIN_EMAIL, "arjun.sharmalakh@gmail.com"] as const;

export function isAdminEmail(email: string | null | undefined): boolean {
  return Boolean(email && (ADMIN_EMAILS as readonly string[]).includes(email.trim().toLowerCase()));
}

export const supabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

const SESSION_KEY = "vyron.supabase.session";
const DEV_ADMIN_KEY = "vyron.admin.dev";

export type SupabaseUser = { id: string; email?: string };
export type SupabaseSession = {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  user: SupabaseUser;
};

export function getStoredSession(): SupabaseSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SupabaseSession;
    if (!parsed.access_token || !parsed.user?.id) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function storeSession(session: SupabaseSession | null) {
  if (typeof window === "undefined") return;
  try {
    if (session) window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else window.localStorage.removeItem(SESSION_KEY);
  } catch {
    /* storage bloqueado: sessão vale só nesta aba via memória do chamador */
  }
  window.dispatchEvent(new Event("vyron:auth-changed"));
}

async function authRequest(path: string, body: unknown): Promise<SupabaseSession> {
  if (!supabaseConfigured) throw new Error("Supabase não configurado.");
  const res = await fetch(`${SUPABASE_URL}/auth/v1/${path}`, {
    method: "POST",
    headers: { apikey: SUPABASE_ANON_KEY!, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    throw new Error(
      typeof data["error_description"] === "string"
        ? data["error_description"]
        : typeof data["msg"] === "string"
          ? data["msg"]
          : "Não consegui entrar. Confira e-mail e senha.",
    );
  }
  const session: SupabaseSession = {
    access_token: String(data["access_token"]),
    refresh_token: String(data["refresh_token"]),
    expires_at: Number(data["expires_at"] ?? Math.floor(Date.now() / 1000) + 3600),
    user: data["user"] as SupabaseUser,
  };
  storeSession(session);
  return session;
}

export function signInAdmin(email: string, password: string): Promise<SupabaseSession> {
  return authRequest("token?grant_type=password", { email: email.trim(), password });
}

export async function signOutAdmin(): Promise<void> {
  const session = getStoredSession();
  storeSession(null);
  if (typeof window !== "undefined") window.sessionStorage.removeItem(DEV_ADMIN_KEY);
  if (!supabaseConfigured || !session) return;
  await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
    method: "POST",
    headers: { apikey: SUPABASE_ANON_KEY!, Authorization: `Bearer ${session.access_token}` },
  }).catch(() => undefined);
}

/** Sessão válida, renovando o token se ele venceu. */
export async function getValidSession(): Promise<SupabaseSession | null> {
  const session = getStoredSession();
  if (!session) return null;
  if (session.expires_at * 1000 > Date.now() + 30_000) return session;
  if (!supabaseConfigured || !session.refresh_token) return null;
  try {
    return await authRequest("token?grant_type=refresh_token", {
      refresh_token: session.refresh_token,
    });
  } catch (error) {
    // Sem internet a conta continua: só sai se o servidor recusar.
    if (!(error instanceof TypeError)) storeSession(null);
    return null;
  }
}

/**
 * Chamada REST (PostgREST). Sem sessão usa a chave pública — o RLS
 * decide o que volta (conteúdo público ativo, nada sensível).
 */
export async function supabaseRest<T>(
  path: string,
  init: { method?: string; body?: unknown; prefer?: string; auth?: boolean } = {},
): Promise<T> {
  if (!supabaseConfigured) throw new Error("Supabase não configurado.");
  const session = init.auth === false ? null : await getValidSession();
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    method: init.method ?? "GET",
    headers: {
      apikey: SUPABASE_ANON_KEY!,
      Authorization: `Bearer ${session?.access_token ?? SUPABASE_ANON_KEY}`,
      "Content-Type": "application/json",
      ...(init.prefer ? { Prefer: init.prefer } : {}),
    },
    body: init.body === undefined ? null : JSON.stringify(init.body),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    throw new Error(
      typeof data["message"] === "string" ? data["message"] : `Supabase respondeu ${res.status}.`,
    );
  }
  if (res.status === 204) return undefined as T;
  return (await res.json().catch(() => undefined)) as T;
}

/**
 * A conta é admin? Duas travas: o e-mail estar em ADMIN_EMAILS e existir
 * a linha dela em `admin_accounts`. Mesmo se esta checagem fosse burlada
 * na tela, o RLS barra a escrita.
 */
export async function verifyAdmin(session: SupabaseSession): Promise<boolean> {
  if (!isAdminEmail(session.user.email)) return false;
  try {
    const rows = await supabaseRest<Array<{ user_id: string }>>(
      `admin_accounts?select=user_id&user_id=eq.${session.user.id}`,
    );
    return rows.length === 1;
  } catch {
    return false;
  }
}

/** Modo local só em desenvolvimento (npm run dev), nunca no app entregue. */
export function devAdminEnabled(): boolean {
  if (!import.meta.env.DEV || typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(DEV_ADMIN_KEY) === "1";
  } catch {
    return false;
  }
}

export function enableDevAdmin() {
  if (!import.meta.env.DEV || typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(DEV_ADMIN_KEY, "1");
  } catch {
    /* sem storage, sem modo local */
  }
  window.dispatchEvent(new Event("vyron:auth-changed"));
}

/** Pra mostrar o atalho do painel só pra quem pode entrar. */
export function hasAdminAccessSync(): boolean {
  const session = getStoredSession();
  if (!session) return false;
  return isAdminEmail(session.user.email);
}
