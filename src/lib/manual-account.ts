import { SUPABASE_ANON_KEY, SUPABASE_URL, supabaseRest } from "@/lib/supabase";

export const freeKeyFor = async (email: string) => {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`vyron-livre|${email.trim().toLowerCase()}`),
  );
  const hex = [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `Vy1!livre-${hex.slice(0, 40)}`;
};

type Profile = { id: string; email: string | null; display_name: string | null; tag: string | null };

export async function addManualAccount(input: {
  email: string;
  name: string;
  products: string[];
  days: number;
}): Promise<{ profile: Profile; created: boolean }> {
  const email = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("E-mail inválido.");
  const find = async () =>
    (
      await supabaseRest<Profile[]>(
        `profiles?select=id,email,display_name,tag&email=ilike.${encodeURIComponent(email)}&limit=1`,
      )
    )[0] ?? null;
  let profile = await find();
  let created = false;
  if (!profile) {
    // Signup direto, sem storeSession: sessão admin continua intacta.
    const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        password: await freeKeyFor(email),
        data: { display_name: input.name.trim() || email.split("@")[0] },
      }),
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    const user = (data["user"] ?? data) as { id?: string; identities?: unknown[] };
    if (!res.ok && !/already|registered|exists/i.test(String(data["msg"] ?? data["message"] ?? "")))
      throw new Error(String(data["msg"] ?? data["message"] ?? "Não consegui criar a conta."));
    profile = await find();
    if (!profile && user.id && !(Array.isArray(user.identities) && user.identities.length === 0)) {
      profile = { id: user.id, email, display_name: input.name.trim() || null, tag: null };
      created = true;
    } else if (profile) created = res.ok;
    if (!profile) throw new Error("Conta já existe, mas sem perfil. Peça pra pessoa entrar uma vez.");
  }
  if (input.name.trim())
    await supabaseRest(`profiles?id=eq.${profile.id}`, {
      method: "PATCH",
      body: { display_name: input.name.trim() },
      prefer: "return=minimal",
    }).catch(() => undefined);
  if (input.products.length)
    await supabaseRest("entitlements", {
      method: "POST",
      body: input.products.map((product_id) => ({
        user_id: profile!.id,
        product_id,
        active: true,
        source: "admin",
        expires_at:
          input.days > 0 ? new Date(Date.now() + input.days * 86_400_000).toISOString() : null,
      })),
      prefer: "resolution=merge-duplicates,return=minimal",
    });
  return { profile: (await find()) ?? profile, created };
}
