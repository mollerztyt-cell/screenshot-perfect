import { syncEntitlementsToLocal } from "@/lib/admin-content";
import {
  getProfileIdentity,
  notifyProfileChanged,
  parseProfileIdentity,
  PROFILE_STORAGE_KEY,
} from "@/lib/profile";
import {
  isAdminEmail,
  signInAdmin,
  signOutAdmin,
  storeSession,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
  supabaseConfigured,
  supabaseRest,
  type SupabaseSession,
} from "@/lib/supabase";
import { AuthError, type AuthProblem } from "./login-error";
import { digest, inApp, machineId, markThisPc } from "./login-machine";

/**
 * Entrada só com o e-mail (Supabase Auth, sem dependência nova).
 *
 * A placa-mãe é a chave. Por baixo, toda conta tem uma senha que ninguém
 * vê nem digita, e ela pode ser de dois tipos:
 *  - livre: calculada só do e-mail. Vale até o app abrir a conta num PC.
 *  - da placa: calculada do e-mail + placa-mãe. O primeiro PC que entra
 *    pelo app troca a livre por esta, e aí nenhum outro PC abre a conta.
 * No painel admin, "Liberar PC" (função liberar_pc no banco) volta a
 * conta pra livre: o cálculo de lá tem que ser igual ao freeKey daqui.
 */

/** O Supabase responde em inglês: aqui vira português de gente. */
function translate(error: unknown): AuthError {
  if (error instanceof AuthError) return error;
  // fetch sem rede (ou servidor fora) é sempre TypeError.
  if (error instanceof TypeError) {
    return new AuthError("rede", "Sem conexão com o Vyron. Confira sua internet e tente de novo.");
  }
  const text = error instanceof Error ? error.message : "";
  const known: [RegExp, AuthProblem, string][] = [
    [/invalid login|invalid credentials/i, "login", "Não consegui entrar com esse e-mail."],
    [/already (been )?registered|already exists/i, "existe", "Esse e-mail já entrou em outro PC."],
    [/not confirmed/i, "outro", "Abra o link que mandamos pro seu e-mail e clique em Entrar."],
    [
      /security purposes|rate limit|too many/i,
      "outro",
      "Muitas tentativas seguidas. Espere um minuto e tente de novo.",
    ],
    [/invalid.*(email|format)|validate email/i, "outro", "Esse e-mail não parece certo."],
    // Contas novas fechadas no Supabase, ou compra devolvida: só entra quem comprou.
    [
      /signups? not allowed|disabled|banned/i,
      "sem-acesso",
      "Esse e-mail ainda não tem o Vyron, ou já está ligado a outro PC.",
    ],
    [/não configurado/i, "outro", "A entrada ainda não está ligada neste Vyron."],
  ];
  const hit = known.find(([pattern]) => pattern.test(text));
  return hit
    ? new AuthError(hit[1], hit[2])
    : new AuthError("outro", "Não deu certo agora. Tente de novo em instantes.");
}

type Json = Record<string, unknown>;

async function auth(path: string, method: "POST" | "PUT", body: unknown, token?: string) {
  if (!supabaseConfigured) throw new Error("Supabase não configurado.");
  const res = await fetch(`${SUPABASE_URL}/auth/v1/${path}`, {
    method,
    headers: {
      apikey: SUPABASE_ANON_KEY,
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as Json;
  if (!res.ok) {
    const text = data["msg"] ?? data["error_description"] ?? data["message"];
    throw new Error(typeof text === "string" ? text : `erro ${res.status}`);
  }
  return data;
}

// "Vy1!" atende projeto que exige maiúscula, número e símbolo.
const freeKey = async (email: string) =>
  `Vy1!livre-${(await digest(`vyron-livre|${email}`)).slice(0, 40)}`;
const boardKey = async (email: string, machine: string) =>
  `Vy1!placa-${(await digest(`vyron-placa|${email}|${machine}`)).slice(0, 40)}`;

/** Entra e devolve o nome da conta. */
export async function enterWithEmail(address: string): Promise<string> {
  const email = address.toLowerCase();
  try {
    const machine = await machineId();
    const free = await freeKey(email);
    // Admin entra igual todo mundo, só com o e-mail, e sem trava de PC:
    // a senha dele no Auth fica sempre a livre. A senha manual separada
    // é só do dono principal e só é pedida em /admin, nunca nesta tela.
    const admin = isAdminEmail(email);
    const mine = !admin && machine ? await boardKey(email, machine) : free;
    const session =
      (await tryKey(email, mine)) ??
      (!admin && machine ? await claim(email, free, mine) : null) ??
      (await firstTime(email, mine));
    if (!session) throw refusal(email);
    await markThisPc(machine);
    return await bringAccount(session);
  } catch (error) {
    throw translate(error);
  }
}

/** A chave abre a conta? null quando não. */
async function tryKey(email: string, key: string): Promise<SupabaseSession | null> {
  try {
    return await signInAdmin(email, key);
  } catch (error) {
    if (translate(error).problem === "login") return null;
    throw error;
  }
}

/** Conta livre: este PC vira o dono dela. */
async function claim(email: string, free: string, mine: string): Promise<SupabaseSession | null> {
  const session = await tryKey(email, free);
  if (!session) return null;
  try {
    const change = { password: mine, current_password: free };
    await auth("user", "PUT", change, session.access_token);
    return session;
  } catch (error) {
    // Entrar sem trancar deixaria a conta aberta pra outro PC.
    await signOutAdmin();
    throw error;
  }
}

/** E-mail que nunca entrou. null quando a conta já existe. */
async function firstTime(email: string, mine: string): Promise<SupabaseSession | null> {
  // Só entra quem comprou ou quem o dono adicionou: e-mail novo sem
  // compra paga (vyron_purchases/pedidos) e sem conta manual não cria conta.
  let allowed = false;
  try {
    allowed = await supabaseRest<boolean>("rpc/email_pode_entrar", {
      method: "POST",
      body: { endereco: email },
      auth: false,
    });
  } catch {
    allowed = false;
  }
  if (!allowed) {
    throw new AuthError(
      "sem-acesso",
      "Esse e-mail ainda não tem acesso ao Vyron. Use o e-mail da compra ou fale com o suporte.",
    );
  }
  let data: Json;
  try {
    data = await auth("signup", "POST", { email, password: mine });
  } catch (error) {
    if (translate(error).problem === "existe") return null;
    throw error;
  }
  const user = data["user"] as SupabaseSession["user"] | undefined;
  if (typeof data["access_token"] === "string" && user?.id) {
    const session: SupabaseSession = {
      access_token: data["access_token"],
      refresh_token: String(data["refresh_token"] ?? ""),
      expires_at: Number(data["expires_at"] ?? Math.floor(Date.now() / 1000) + 3600),
      user,
    };
    storeSession(session);
    return session;
  }
  // Com o "Confirm email" ligado o Supabase não acusa e-mail repetido:
  // só devolve um usuário sem identidade.
  const { identities } = (user ?? data) as { identities?: unknown };
  if (Array.isArray(identities) && identities.length === 0) return null;
  throw new Error("Email not confirmed");
}

function refusal(email: string): AuthError {
  // Admin sem a senha livre no banco (SQL de reset ainda não rodado):
  // erro comum de login, sem falar de dono nem de painel nesta tela.
  if (isAdminEmail(email)) {
    return new AuthError("login", "Não consegui entrar com esse e-mail.");
  }
  return new AuthError(
    "outro-pc",
    inApp()
      ? "Esse e-mail está ligado a outro PC. Se você trocou de computador, fale com o suporte."
      : "Esse e-mail está ligado a um PC. Entre pelo app do Vyron nele.",
  );
}

/* ------------------------------------------------------------------ */
/* E-mail digitado errado                                               */
/* ------------------------------------------------------------------ */

const DOMAINS =
  "gmail.com hotmail.com outlook.com yahoo.com icloud.com live.com msn.com yahoo.com.br hotmail.com.br outlook.com.br uol.com.br bol.com.br terra.com.br".split(
    " ",
  );
const REAL = new Set([...DOMAINS, "mail.com", "email.com", "ymail.com", "gmx.com", "me.com"]);

function distance(a: string, b: string): number {
  let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) {
      next[j] = Math.min(
        (row[j] ?? 0) + 1,
        (next[j - 1] ?? 0) + 1,
        (row[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    row = next;
  }
  return row[b.length] ?? 0;
}

/** "gbzin@gmial.com" vira "gbzin@gmail.com"; "" quando está tudo certo. */
export function betterEmail(email: string): string {
  const [name = "", domain = ""] = email.toLowerCase().split("@");
  if (!domain || REAL.has(domain)) return "";
  if (domain === "gmail.com.br") return `${name}@gmail.com`;
  const near = DOMAINS.find((real) => distance(domain, real) <= (real.length > 9 ? 2 : 1));
  const swapped = DOMAINS.find(
    (real) =>
      real.length === domain.length && [...real].sort().join("") === [...domain].sort().join(""),
  );
  const fix = swapped ?? near;
  return fix ? `${name}@${fix}` : "";
}

/* ------------------------------------------------------------------ */
/* O que é da conta e fica neste PC                                     */
/* ------------------------------------------------------------------ */

const ACCOUNT_KEY = "vyron.account.id";
const TAG_KEY = "vyron.account.tag";
const stashKey = (id: string) => `vyron.account.${id}`;
/** Perfil e compras: trocar de conta não pode levar isso pra outra pessoa. */
const isAccountKey = (key: string) =>
  key === PROFILE_STORAGE_KEY || key === "vyron.comfortOwned" || key.startsWith("vyron.owned.");

function announceAccount() {
  notifyProfileChanged();
  window.dispatchEvent(new Event("vyron:owned-changed"));
  window.dispatchEvent(new Event("vyron:comfort-changed"));
}

/** Guarda o que é da conta e limpa, na saída. */
export function stashAccount(id: string) {
  const store = window.localStorage;
  try {
    const mine = Object.keys(store).filter(isAccountKey);
    store.setItem(
      stashKey(id),
      JSON.stringify(Object.fromEntries(mine.map((key) => [key, store.getItem(key)]))),
    );
    for (const key of mine) store.removeItem(key);
    store.removeItem(TAG_KEY);
    store.removeItem(ACCOUNT_KEY);
  } catch {
    /* sem espaço pra guardar: fica como está em vez de perder */
  }
  announceAccount();
}

function unstashAccount(id: string) {
  const store = window.localStorage;
  const before = store.getItem(ACCOUNT_KEY);
  if (before === id) return;
  if (before) stashAccount(before);
  const saved = store.getItem(stashKey(id));
  if (saved) {
    for (const [key, value] of Object.entries(JSON.parse(saved) as Record<string, unknown>)) {
      if (isAccountKey(key) && typeof value === "string") store.setItem(key, value);
    }
    store.removeItem(stashKey(id));
  }
  store.setItem(ACCOUNT_KEY, id);
}

function saveLocalName(name: string) {
  let saved: Json = {};
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(PROFILE_STORAGE_KEY) ?? "{}");
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) saved = parsed as Json;
  } catch {
    saved = {};
  }
  try {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify({ ...saved, name }));
  } catch {
    /* sem storage: vale só nesta visita */
  }
  notifyProfileChanged();
}

/** Nome que a pessoa salvou neste PC, ou "" se nunca mexeu. */
function savedLocalName(): string {
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    const name = raw ? (JSON.parse(raw) as { name?: unknown }).name : "";
    return typeof name === "string" && name.trim() ? parseProfileIdentity(raw).name : "";
  } catch {
    return "";
  }
}

const newTag = () => String(1000 + ((crypto.getRandomValues(new Uint32Array(1))[0] ?? 0) % 9000));

/** A conta que está neste PC agora ("" sem conta). */
export function localAccountId(): string {
  try {
    return window.localStorage.getItem(ACCOUNT_KEY) ?? "";
  } catch {
    return "";
  }
}

/** Junta a conta com este PC: nome, número e compras. Devolve o nome. */
export async function bringAccount(session: SupabaseSession): Promise<string> {
  const { id, email = "" } = session.user;
  try {
    unstashAccount(id);
  } catch {
    /* storage bloqueado: segue com o que veio do servidor */
  }
  const fromEmail = email.split("@")[0] ?? "";
  let name = "";
  let tag = "";
  try {
    const rows = await supabaseRest<{ display_name: string | null; tag: string | null }[]>(
      `profiles?select=display_name,tag&id=eq.${id}`,
    );
    const row = rows[0];
    const saved = row?.display_name?.trim() ?? "";
    // O banco começa com o pedaço do e-mail: isso não é um nome escolhido.
    name = saved && saved !== fromEmail ? saved : savedLocalName() || saved;
    tag = row?.tag?.trim() ?? "";
    if (row && (name !== saved || !tag)) {
      tag ||= newTag();
      await saveAccountProfile(id, { display_name: name, tag });
    }
  } catch {
    /* conta entrou; o perfil fica com o que já se sabe */
  }
  name ||= savedLocalName() || fromEmail || getProfileIdentity().name;
  try {
    if (tag) window.localStorage.setItem(TAG_KEY, tag);
  } catch {
    /* sem storage */
  }
  saveLocalName(name);
  await syncEntitlementsToLocal();
  announceAccount();
  return name;
}

export async function saveAccountProfile(
  id: string,
  patch: { display_name?: string; tag?: string },
): Promise<void> {
  await supabaseRest(`profiles?id=eq.${id}`, {
    method: "PATCH",
    body: patch,
    prefer: "return=minimal",
  });
}
