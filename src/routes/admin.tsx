import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDown, ArrowUp, BadgeCheck, Clapperboard, Gamepad2, ImagePlus, KeyRound,
  LayoutDashboard, Megaphone, MessagesSquare, Plus, ShieldCheck, Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { pageHead } from "@/lib/metadata";
import { consoleLibraries } from "@/lib/data";
import { useFriendsState } from "@/lib/friends";
import { useProfileIdentity } from "@/lib/profile";
import {
  publishAdminContent, refreshAdminContent, useAdminContent,
  type AdminAnnouncement, type AdminBanner, type AdminContent, type CatalogOverride,
} from "@/lib/admin-content";
import {
  ADMIN_EMAIL, devAdminEnabled, enableDevAdmin, getValidSession, signInAdmin,
  signOutAdmin, supabaseConfigured, supabaseRest, verifyAdmin, type SupabaseSession,
} from "@/lib/supabase";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin")({
  component: AdminPage,
  head: () => pageHead("Painel admin", "Controle do Vyron: banners, jogos, licenças, chats, vídeos e avisos."),
});

const PRODUCTS = [
  { id: "comfort", title: "Comfort" },
  { id: "mobile", title: "Mobile" },
  { id: "vyron-steam", title: "Vyron Steam" },
  { id: "expansoes", title: "Expansões" },
  { id: "licenca", title: "Licença adicional" },
] as const;

const TABS = [
  { id: "geral", label: "Visão geral", icon: LayoutDashboard },
  { id: "banners", label: "Banners", icon: ImagePlus },
  { id: "jogos", label: "Jogos", icon: Gamepad2 },
  { id: "licencas", label: "Licenças", icon: KeyRound },
  { id: "chats", label: "Chats", icon: MessagesSquare },
  { id: "videos", label: "Vídeos", icon: Clapperboard },
  { id: "aviso", label: "Aviso geral", icon: Megaphone },
] as const;
type TabId = (typeof TABS)[number]["id"];

const input =
  "w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 text-sm text-white placeholder:text-zinc-500 focus-visible:outline-2 focus-visible:outline-primary";
const label = "mb-1 block text-xs font-bold text-zinc-400";
const panel = "rounded-2xl border border-white/10 bg-card/70 p-5";
const primaryBtn =
  "inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground transition hover:brightness-110 disabled:opacity-40";
const ghostBtn =
  "inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm font-bold text-white transition hover:bg-white/10 disabled:opacity-40";

const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

function Toggle({ checked, onChange, text }: { checked: boolean; onChange: (v: boolean) => void; text: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        "inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold transition",
        checked ? "bg-violet-500/25 text-violet-200" : "bg-black/50 text-zinc-500 opacity-60",
      )}
    >
      <span className={cn("size-2 rounded-full", checked ? "bg-violet-300" : "bg-zinc-600")} />
      {text}
    </button>
  );
}

function AdminPage() {
  const [checking, setChecking] = useState(true);
  const [session, setSession] = useState<SupabaseSession | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [dev, setDev] = useState(false);
  const [tab, setTab] = useState<TabId>("geral");
  const content = useAdminContent();

  const check = useCallback(async () => {
    setChecking(true);
    setDev(devAdminEnabled());
    const current = await getValidSession();
    setSession(current);
    setIsAdmin(current ? await verifyAdmin(current) : false);
    setChecking(false);
  }, []);

  useEffect(() => {
    void check();
    void refreshAdminContent(true);
  }, [check]);

  const save = useCallback(
    async (next: AdminContent, what: string) => {
      try {
        const where = await publishAdminContent(content, next);
        if (where === "supabase") {
          void supabaseRest("admin_audit", {
            method: "POST",
            body: [{ action: what }],
            prefer: "return=minimal",
          }).catch(() => undefined);
          toast.success(`${what} — publicado no Supabase.`);
        } else {
          toast.success(`${what} — salvo neste aparelho (Supabase não ligado).`);
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Não consegui salvar.");
      }
    },
    [content],
  );

  if (checking) {
    return <div className="flex min-h-[60dvh] items-center justify-center text-sm text-zinc-400">Conferindo sua conta…</div>;
  }
  if (!isAdmin && !dev) {
    return <AdminLogin session={session} onDone={() => void check()} />;
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-8 lg:px-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs font-bold tracking-widest text-violet-300 uppercase">
            <ShieldCheck className="size-4" /> Só a sua conta
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Painel admin</h1>
          <p className="mt-1 text-sm text-zinc-400">
            {dev && !session
              ? "Modo local de desenvolvimento: as edições valem neste aparelho. No app entregue, só entra a conta admin do Supabase."
              : `Conectado como ${session?.user.email ?? "admin"} · ${supabaseConfigured ? "Supabase ligado" : "Supabase não configurado"}`}
          </p>
        </div>
        <button
          type="button"
          className={ghostBtn}
          onClick={() => void signOutAdmin().then(() => void check())}
        >
          Sair do painel
        </button>
      </header>

      <nav aria-label="Seções do painel" className="mt-6 flex flex-wrap gap-2">
        {TABS.map(({ id, label: text, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-current={tab === id ? "page" : undefined}
            onClick={() => setTab(id)}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition",
              tab === id ? "bg-primary text-primary-foreground" : "bg-white/[0.05] text-zinc-300 hover:bg-white/10",
            )}
          >
            <Icon className="size-4" /> {text}
          </button>
        ))}
      </nav>

      <div className="mt-6">
        {tab === "geral" && <Overview content={content} go={setTab} />}
        {tab === "banners" && <Banners content={content} save={save} />}
        {tab === "jogos" && <Games content={content} save={save} />}
        {tab === "licencas" && <Licenses remote={Boolean(session && isAdmin)} />}
        {tab === "chats" && <Chats remote={Boolean(session && isAdmin)} />}
        {tab === "videos" && <Videos content={content} save={save} />}
        {tab === "aviso" && <Announcement content={content} save={save} />}
      </div>
    </div>
  );
}

function AdminLogin({ session, onDone }: { session: SupabaseSession | null; onDone: () => void }) {
  const [email, setEmail] = useState(ADMIN_EMAIL ?? "");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const enter = async () => {
    setBusy(true);
    setError("");
    try {
      const current = await signInAdmin(email, password);
      if (!(await verifyAdmin(current))) {
        await signOutAdmin();
        setError("Esta conta não é a admin do Vyron. O painel é de uma conta só.");
        return;
      }
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não consegui entrar.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[70dvh] w-full max-w-md flex-col justify-center px-6 py-10">
      <ShieldCheck className="size-10 text-violet-300" />
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight">Painel admin</h1>
      <p className="mt-2 text-sm leading-relaxed text-zinc-400">
        Vinculado a uma conta só. Quem não é essa conta não entra — e mesmo forçando a tela,
        o banco (RLS) barra qualquer leitura sensível ou escrita.
      </p>
      {session && (
        <p className="mt-3 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-200">
          Você está conectado como {session.user.email}, que não é a conta admin.
        </p>
      )}
      {!supabaseConfigured ? (
        <div className="mt-5 rounded-2xl border border-white/10 bg-card/70 p-5 text-sm leading-relaxed text-zinc-300">
          <p className="font-bold text-white">Supabase ainda não ligado neste app.</p>
          <p className="mt-2">
            Rode <code className="text-violet-300">docs/supabase-admin-schema.sql</code> no SQL Editor do seu
            projeto Supabase, cadastre a sua conta como admin (instruções no arquivo) e ponha
            <code className="text-violet-300"> VITE_SUPABASE_URL</code>,
            <code className="text-violet-300"> VITE_SUPABASE_ANON_KEY</code> e
            <code className="text-violet-300"> VITE_VYRON_ADMIN_EMAIL</code> nas variáveis do app.
          </p>
          {import.meta.env.DEV && (
            <button type="button" className={cn(primaryBtn, "mt-4")} onClick={() => { enableDevAdmin(); onDone(); }}>
              Abrir em modo local (só desenvolvimento)
            </button>
          )}
        </div>
      ) : (
        <form
          className="mt-5 space-y-3"
          onSubmit={(e) => { e.preventDefault(); void enter(); }}
        >
          <div>
            <label className={label} htmlFor="admin-email">E-mail da conta admin</label>
            <input id="admin-email" className={input} type="email" autoComplete="username"
              value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div>
            <label className={label} htmlFor="admin-password">Senha</label>
            <input id="admin-password" className={input} type="password" autoComplete="current-password"
              value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          {error && <p role="alert" className="text-sm font-semibold text-red-300">{error}</p>}
          <button type="submit" className={cn(primaryBtn, "w-full justify-center")} disabled={busy}>
            {busy ? "Entrando…" : "Entrar no painel"}
          </button>
        </form>
      )}
      <Link to="/" className="mt-5 text-sm font-bold text-zinc-400 hover:text-white">← Voltar ao Início</Link>
    </div>
  );
}

type Save = (next: AdminContent, what: string) => Promise<void>;

function Overview({ content, go }: { content: AdminContent; go: (tab: TabId) => void }) {
  const cards: Array<{ tab: TabId; title: string; detail: string }> = [
    { tab: "banners", title: "Banners do Início", detail: `${content.banners.filter((b) => b.active).length} ativo(s) do painel${content.bannersReplace ? " · só os do painel" : " · antes dos de fábrica"}` },
    { tab: "jogos", title: "Jogos do launcher", detail: `${content.catalogOverrides.filter((o) => o.active && o.action === "add").length} entrando · ${content.catalogOverrides.filter((o) => o.active && o.action === "hide").length} saindo` },
    { tab: "licencas", title: "Licenças", detail: "Ver, liberar e tirar Comfort, Mobile, Vyron Steam e Expansões de cada conta." },
    { tab: "chats", title: "Chats", detail: "Ler as conversas pra manter a comunidade segura e apagar mensagem." },
    { tab: "videos", title: "Vídeos", detail: content.videos.map((v) => `${v.title}: ${v.url ? "com vídeo" : "sem vídeo"}`).join(" · ") },
    { tab: "aviso", title: "Aviso geral", detail: content.announcement?.active ? `No ar: “${content.announcement.title}”` : "Nenhum aviso no ar." },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((card) => (
        <button key={card.tab} type="button" onClick={() => go(card.tab)}
          className={cn(panel, "text-left transition hover:border-violet-400/40")}>
          <p className="font-extrabold">{card.title}</p>
          <p className="mt-1 text-sm leading-relaxed text-zinc-400">{card.detail}</p>
        </button>
      ))}
    </div>
  );
}

function Banners({ content, save }: { content: AdminContent; save: Save }) {
  const [draft, setDraft] = useState<AdminBanner>({
    id: "", title: "", subtitle: "", cta: "", href: "/consoles", artUrl: "",
    position: "50% center", sortOrder: content.banners.length, active: true,
  });
  const sorted = useMemo(
    () => [...content.banners].sort((a, b) => a.sortOrder - b.sortOrder),
    [content.banners],
  );
  const commit = (banners: AdminBanner[], what: string, replace = content.bannersReplace) =>
    void save({ ...content, banners: banners.map((b, i) => ({ ...b, sortOrder: i })), bannersReplace: replace }, what);

  return (
    <div className="space-y-4">
      <section className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-extrabold">Como os banners do painel entram</h2>
            <p className="text-sm text-zinc-400">Desligado: os seus aparecem primeiro e os 9 de fábrica continuam girando depois.</p>
          </div>
          <Toggle checked={content.bannersReplace} text="Só os do painel"
            onChange={(v) => commit(sorted, v ? "Banners: só os do painel" : "Banners: painel + fábrica", v)} />
        </div>
      </section>

      <section className={panel}>
        <h2 className="font-extrabold">{draft.id ? "Editar banner" : "Novo banner"}</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div><label className={label}>Título</label>
            <input className={input} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="Ex.: Novo jogo chegou" /></div>
          <div><label className={label}>Texto de baixo</label>
            <input className={input} value={draft.subtitle} onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })} placeholder="Ex.: Já disponível no catálogo" /></div>
          <div className="sm:col-span-2"><label className={label}>Link da arte (imagem larga)</label>
            <input className={input} value={draft.artUrl} onChange={(e) => setDraft({ ...draft, artUrl: e.target.value })} placeholder="https://…" /></div>
          <div><label className={label}>Botão (opcional)</label>
            <input className={input} value={draft.cta} onChange={(e) => setDraft({ ...draft, cta: e.target.value })} placeholder="Ex.: Conferir" /></div>
          <div><label className={label}>Pra onde o botão leva</label>
            <select className={input} value={draft.href} onChange={(e) => setDraft({ ...draft, href: e.target.value })}>
              <option value="/consoles">Consoles</option><option value="/loja">Loja</option>
              <option value="/celular">Jogar no celular</option><option value="/multiplayer">Multiplayer</option>
              <option value="/vyron-steam">Vyron Steam</option><option value="/big-picture">Big Picture</option>
            </select></div>
          <div><label className={label}>Enquadramento da arte</label>
            <input className={input} value={draft.position} onChange={(e) => setDraft({ ...draft, position: e.target.value })} placeholder="50% center" /></div>
        </div>
        {draft.artUrl && <img src={draft.artUrl} alt="" className="mt-4 aspect-[21/9] w-full rounded-xl object-cover" style={{ objectPosition: draft.position }} />}
        <div className="mt-4 flex gap-2">
          <button type="button" className={primaryBtn} disabled={!draft.title.trim() || !draft.artUrl.trim()}
            onClick={() => {
              const banner = { ...draft, id: draft.id || uid() };
              commit(draft.id ? sorted.map((b) => (b.id === banner.id ? banner : b)) : [...sorted, banner],
                draft.id ? "Banner editado" : "Banner criado");
              setDraft({ ...draft, id: "", title: "", subtitle: "", cta: "", artUrl: "" });
            }}>
            <Plus className="size-4" /> {draft.id ? "Salvar banner" : "Adicionar banner"}
          </button>
          {draft.id && <button type="button" className={ghostBtn} onClick={() => setDraft({ ...draft, id: "", title: "", artUrl: "" })}>Cancelar edição</button>}
        </div>
      </section>

      {sorted.map((banner, index) => (
        <section key={banner.id} className={cn(panel, "flex flex-wrap items-center gap-4", !banner.active && "opacity-50")}>
          <img src={banner.artUrl} alt="" className="h-16 w-32 rounded-lg object-cover" style={{ objectPosition: banner.position }} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-extrabold">{banner.title}</p>
            <p className="truncate text-sm text-zinc-400">{banner.subtitle || "Sem texto"} · {banner.href}</p>
          </div>
          <Toggle checked={banner.active} text={banner.active ? "No ar" : "Fora do ar"}
            onChange={(v) => commit(sorted.map((b) => (b.id === banner.id ? { ...b, active: v } : b)), v ? "Banner no ar" : "Banner fora do ar")} />
          <button type="button" aria-label="Subir" className={ghostBtn} disabled={index === 0}
            onClick={() => { const next = [...sorted]; [next[index - 1], next[index]] = [next[index]!, next[index - 1]!]; commit(next, "Ordem dos banners"); }}>
            <ArrowUp className="size-4" /></button>
          <button type="button" aria-label="Descer" className={ghostBtn} disabled={index === sorted.length - 1}
            onClick={() => { const next = [...sorted]; [next[index + 1], next[index]] = [next[index]!, next[index + 1]!]; commit(next, "Ordem dos banners"); }}>
            <ArrowDown className="size-4" /></button>
          <button type="button" className={ghostBtn} onClick={() => setDraft(banner)}>Editar</button>
          <button type="button" aria-label="Apagar banner" className={cn(ghostBtn, "text-red-300")}
            onClick={() => commit(sorted.filter((b) => b.id !== banner.id), "Banner apagado")}>
            <Trash2 className="size-4" /></button>
        </section>
      ))}
      {sorted.length === 0 && <p className="text-sm text-zinc-400">Nenhum banner do painel ainda — o Início gira os 9 de fábrica.</p>}
    </div>
  );
}

function Games({ content, save }: { content: AdminContent; save: Save }) {
  const consoles = Object.keys(consoleLibraries);
  const [draft, setDraft] = useState<CatalogOverride>({
    id: "", consoleKey: "PS5", action: "add", title: "", coverUrl: "", badge: "Grátis", active: true,
  });
  const commit = (catalogOverrides: CatalogOverride[], what: string) =>
    void save({ ...content, catalogOverrides }, what);

  return (
    <div className="space-y-4">
      <section className={panel}>
        <h2 className="font-extrabold">Jogo entra ou sai do launcher</h2>
        <p className="mt-1 text-sm text-zinc-400">
          “Entra” põe o jogo no começo da biblioteca do console. “Sai” esconde um jogo do catálogo pelo nome exato.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div><label className={label}>O que fazer</label>
            <select className={input} value={draft.action} onChange={(e) => setDraft({ ...draft, action: e.target.value as "add" | "hide" })}>
              <option value="add">Jogo entra</option><option value="hide">Jogo sai</option>
            </select></div>
          <div><label className={label}>Console</label>
            <select className={input} value={draft.consoleKey} onChange={(e) => setDraft({ ...draft, consoleKey: e.target.value })}>
              {consoles.map((key) => <option key={key} value={key}>{consoleLibraries[key]!.title} ({key})</option>)}
            </select></div>
          <div><label className={label}>Nome do jogo</label>
            <input className={input} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="Nome exato como aparece" /></div>
          {draft.action === "add" && (
            <>
              <div><label className={label}>Link da capa (vertical)</label>
                <input className={input} value={draft.coverUrl} onChange={(e) => setDraft({ ...draft, coverUrl: e.target.value })} placeholder="https://…" /></div>
              <div><label className={label}>Selo</label>
                <select className={input} value={draft.badge} onChange={(e) => setDraft({ ...draft, badge: e.target.value as CatalogOverride["badge"] })}>
                  <option>Grátis</option><option>Stars Pack</option>
                </select></div>
            </>
          )}
        </div>
        <button type="button" className={cn(primaryBtn, "mt-4")}
          disabled={!draft.title.trim() || (draft.action === "add" && !draft.coverUrl.trim())}
          onClick={() => {
            commit([...content.catalogOverrides, { ...draft, id: uid() }],
              draft.action === "add" ? "Jogo entrou no catálogo" : "Jogo saiu do catálogo");
            setDraft({ ...draft, title: "", coverUrl: "" });
          }}>
          <Plus className="size-4" /> Aplicar
        </button>
      </section>

      {content.catalogOverrides.map((item) => (
        <section key={item.id} className={cn(panel, "flex flex-wrap items-center gap-4", !item.active && "opacity-50")}>
          {item.coverUrl && <img src={item.coverUrl} alt="" className="h-16 w-12 rounded-lg object-cover" />}
          <div className="min-w-0 flex-1">
            <p className="truncate font-extrabold">{item.title}</p>
            <p className="text-sm text-zinc-400">
              {item.action === "add" ? "Entra" : "Sai"} · {consoleLibraries[item.consoleKey]?.title ?? item.consoleKey}
              {item.action === "add" ? ` · ${item.badge}` : ""}
            </p>
          </div>
          <Toggle checked={item.active} text={item.active ? "Valendo" : "Pausado"}
            onChange={(v) => commit(content.catalogOverrides.map((o) => (o.id === item.id ? { ...o, active: v } : o)), "Regra de jogo atualizada")} />
          <button type="button" aria-label="Apagar regra" className={cn(ghostBtn, "text-red-300")}
            onClick={() => commit(content.catalogOverrides.filter((o) => o.id !== item.id), "Regra de jogo apagada")}>
            <Trash2 className="size-4" /></button>
        </section>
      ))}
      {content.catalogOverrides.length === 0 && <p className="text-sm text-zinc-400">Nenhuma regra ainda — o catálogo está como veio de fábrica.</p>}
    </div>
  );
}

type ProfileRow = { id: string; email: string | null; display_name: string | null; tag: string | null };
type EntitlementRow = { user_id: string; product_id: string; active: boolean; expires_at: string | null; source: string | null };
type LicenseKeyRow = { key: string; product_id: string; active: boolean; redeemed_by: string | null; created_at: string };

function Licenses({ remote }: { remote: boolean }) {
  const identity = useProfileIdentity();
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [entitlements, setEntitlements] = useState<EntitlementRow[]>([]);
  const [keys, setKeys] = useState<LicenseKeyRow[]>([]);
  const [search, setSearch] = useState("");
  const [keyProduct, setKeyProduct] = useState<string>("comfort");
  const [localOwned, setLocalOwned] = useState<Record<string, boolean>>({});

  const loadLocal = useCallback(() => {
    const next: Record<string, boolean> = {};
    for (const product of PRODUCTS) {
      const key = product.id === "comfort" ? "vyron.comfortOwned" : `vyron.owned.${product.id}`;
      try { next[product.id] = window.localStorage.getItem(key) === "1"; } catch { next[product.id] = false; }
    }
    setLocalOwned(next);
  }, []);

  const loadRemote = useCallback(async () => {
    if (!remote) return;
    try {
      const [p, e, k] = await Promise.all([
        supabaseRest<ProfileRow[]>("profiles?select=id,email,display_name,tag&order=created_at.asc"),
        supabaseRest<EntitlementRow[]>("entitlements?select=*"),
        supabaseRest<LicenseKeyRow[]>("license_keys?select=*&order=created_at.desc&limit=50"),
      ]);
      setProfiles(p); setEntitlements(e); setKeys(k);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não consegui ler as licenças.");
    }
  }, [remote]);

  useEffect(() => { loadLocal(); void loadRemote(); }, [loadLocal, loadRemote]);

  const has = (userId: string, productId: string) =>
    entitlements.some((e) => e.user_id === userId && e.product_id === productId && e.active &&
      (!e.expires_at || new Date(e.expires_at).getTime() > Date.now()));

  const setEntitlement = async (userId: string, productId: string, active: boolean) => {
    try {
      await supabaseRest("entitlements", {
        method: "POST",
        body: [{ user_id: userId, product_id: productId, active, source: "admin", expires_at: null }],
        prefer: "resolution=merge-duplicates,return=minimal",
      });
      toast.success(active ? "Liberado pra conta." : "Tirado da conta.");
      await loadRemote();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não consegui editar a licença.");
    }
  };

  const setLocal = (productId: string, active: boolean) => {
    const key = productId === "comfort" ? "vyron.comfortOwned" : `vyron.owned.${productId}`;
    try {
      if (active) window.localStorage.setItem(key, "1");
      else window.localStorage.removeItem(key);
    } catch { /* ignore */ }
    window.dispatchEvent(new Event("vyron:owned-changed"));
    window.dispatchEvent(new Event("vyron:comfort-changed"));
    loadLocal();
    toast.success(active ? "Liberado neste aparelho." : "Tirado neste aparelho.");
  };

  const generateKey = async () => {
    const key = `VYRON-${Array.from({ length: 4 }, () =>
      Math.random().toString(36).slice(2, 6).toUpperCase()).join("-")}`;
    try {
      await supabaseRest("license_keys", {
        method: "POST",
        body: [{ key, product_id: keyProduct, active: true }],
        prefer: "return=minimal",
      });
      toast.success(`Chave criada: ${key}`);
      await loadRemote();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não consegui criar a chave.");
    }
  };

  const visible = profiles.filter((p) =>
    `${p.display_name ?? ""} ${p.email ?? ""} ${p.tag ?? ""}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-4">
      {!remote && (
        <section className={panel}>
          <h2 className="font-extrabold">Sua conta neste aparelho ({identity.name}#{identity.tag})</h2>
          <p className="mt-1 text-sm text-zinc-400">
            Sem Supabase ligado, só dá pra editar o que este aparelho tem. Com o Supabase, aqui aparecem
            todas as contas e você libera ou tira o que cada uma tem direito.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {PRODUCTS.map((product) => (
              <Toggle key={product.id} checked={Boolean(localOwned[product.id])} text={product.title}
                onChange={(v) => setLocal(product.id, v)} />
            ))}
          </div>
        </section>
      )}

      {remote && (
        <>
          <section className={panel}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-extrabold">Contas e o que cada uma tem</h2>
              <input className={cn(input, "max-w-xs")} value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por nome, e-mail ou #tag" aria-label="Buscar conta" />
            </div>
            <div className="mt-4 space-y-3">
              {visible.map((profile) => (
                <div key={profile.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-black/30 p-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{profile.display_name ?? "Sem nome"}{profile.tag ? `#${profile.tag}` : ""}</p>
                    <p className="truncate text-xs text-zinc-400">{profile.email ?? profile.id}</p>
                  </div>
                  {PRODUCTS.map((product) => (
                    <Toggle key={product.id} checked={has(profile.id, product.id)} text={product.title}
                      onChange={(v) => void setEntitlement(profile.id, product.id, v)} />
                  ))}
                  <button type="button" className={ghostBtn}
                    onClick={() => void Promise.all(PRODUCTS.map((p) => setEntitlement(profile.id, p.id, true)))}>
                    <BadgeCheck className="size-4" /> Liberar tudo
                  </button>
                </div>
              ))}
              {visible.length === 0 && <p className="text-sm text-zinc-400">Nenhuma conta encontrada. As contas aparecem aqui quando as pessoas criarem login no Supabase.</p>}
            </div>
          </section>

          <section className={panel}>
            <h2 className="font-extrabold">Chaves de licença</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              <select className={cn(input, "max-w-56")} value={keyProduct} onChange={(e) => setKeyProduct(e.target.value)} aria-label="Produto da chave">
                {PRODUCTS.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
              <button type="button" className={primaryBtn} onClick={() => void generateKey()}>
                <KeyRound className="size-4" /> Gerar chave
              </button>
            </div>
            <div className="mt-4 space-y-2">
              {keys.map((item) => (
                <div key={item.key} className={cn("flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-black/30 p-3", !item.active && "opacity-50")}>
                  <code className="font-mono text-sm font-bold">{item.key}</code>
                  <span className="flex-1 text-sm text-zinc-400">
                    {PRODUCTS.find((p) => p.id === item.product_id)?.title ?? item.product_id}
                    {item.redeemed_by ? " · já resgatada" : " · livre"}
                  </span>
                  <Toggle checked={item.active} text={item.active ? "Ativa" : "Revogada"}
                    onChange={(v) => void supabaseRest(`license_keys?key=eq.${encodeURIComponent(item.key)}`, {
                      method: "PATCH", body: { active: v }, prefer: "return=minimal",
                    }).then(loadRemote).catch(() => toast.error("Não consegui editar a chave."))} />
                </div>
              ))}
              {keys.length === 0 && <p className="text-sm text-zinc-400">Nenhuma chave gerada ainda.</p>}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

type MessageRow = { id: string; conversation_id: string; sender_id: string; body: string; created_at: string };

function Chats({ remote }: { remote: boolean }) {
  const friends = useFriendsState();
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    if (!remote) return;
    try {
      const [rows, profiles] = await Promise.all([
        supabaseRest<MessageRow[]>("messages?select=*&order=created_at.desc&limit=300"),
        supabaseRest<ProfileRow[]>("profiles?select=id,email,display_name,tag"),
      ]);
      setMessages(rows);
      setNames(Object.fromEntries(profiles.map((p) => [p.id, p.display_name ?? p.email ?? p.id])));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não consegui ler os chats.");
    }
  }, [remote]);

  useEffect(() => { void load(); }, [load]);

  const localConversations = Object.entries(friends.messages).filter(([, list]) => list.length > 0);
  const visible = messages.filter((m) =>
    `${names[m.sender_id] ?? ""} ${m.body}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-4">
      <p className="text-sm text-zinc-400">
        A tela de Amigos já avisa as pessoas: “A equipe do Vyron pode ler as conversas para manter a comunidade segura.”
      </p>
      {remote ? (
        <section className={panel}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-extrabold">Mensagens recentes</h2>
            <input className={cn(input, "max-w-xs")} value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar pessoa ou texto" aria-label="Buscar nos chats" />
          </div>
          <div className="mt-4 space-y-2">
            {visible.map((message) => (
              <div key={message.id} className="flex items-start gap-3 rounded-xl border border-white/10 bg-black/30 p-3">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-violet-300">
                    {names[message.sender_id] ?? message.sender_id} · {new Date(message.created_at).toLocaleString("pt-BR")}
                  </p>
                  <p className="mt-0.5 text-sm break-words">{message.body}</p>
                </div>
                <button type="button" aria-label="Apagar mensagem" className={cn(ghostBtn, "text-red-300")}
                  onClick={() => void supabaseRest(`messages?id=eq.${message.id}`, { method: "DELETE", prefer: "return=minimal" })
                    .then(() => { toast.success("Mensagem apagada."); return load(); })
                    .catch(() => toast.error("Não consegui apagar."))}>
                  <Trash2 className="size-4" />
                </button>
              </div>
            ))}
            {visible.length === 0 && <p className="text-sm text-zinc-400">Nenhuma mensagem ainda. Quando as contas e os chats reais existirem, elas aparecem aqui.</p>}
          </div>
        </section>
      ) : (
        <section className={panel}>
          <h2 className="font-extrabold">Conversas deste aparelho</h2>
          <p className="mt-1 text-sm text-zinc-400">Sem Supabase, só existem as conversas salvas aqui. Com as contas ligadas, você lê todas.</p>
          <div className="mt-4 space-y-3">
            {localConversations.map(([id, list]) => (
              <div key={id} className="rounded-xl border border-white/10 bg-black/30 p-3">
                <p className="text-xs font-bold text-violet-300">{id}</p>
                {list.map((message) => (
                  <p key={message.id} className="mt-1 text-sm">
                    <span className="font-bold">{message.from === "me" ? "Você" : id}: </span>{message.text}
                  </p>
                ))}
              </div>
            ))}
            {localConversations.length === 0 && <p className="text-sm text-zinc-400">Nenhuma conversa salva neste aparelho.</p>}
          </div>
        </section>
      )}
    </div>
  );
}

function Videos({ content, save }: { content: AdminContent; save: Save }) {
  const [drafts, setDrafts] = useState(content.videos);
  useEffect(() => setDrafts(content.videos), [content.videos]);
  return (
    <div className="space-y-4">
      {drafts.map((video, index) => (
        <section key={video.key} className={panel}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-extrabold">{video.title}</h2>
            <Toggle checked={video.active} text={video.active ? "No ar" : "Fora do ar"}
              onChange={(v) => setDrafts(drafts.map((item, i) => (i === index ? { ...item, active: v } : item)))} />
          </div>
          <label className={cn(label, "mt-3")}>Link do vídeo (.mp4)</label>
          <input className={input} value={video.url} placeholder="https://…/video.mp4"
            onChange={(e) => setDrafts(drafts.map((item, i) => (i === index ? { ...item, url: e.target.value } : item)))} />
          {video.url.trim() && <video src={video.url} controls playsInline className="mt-3 aspect-video w-full max-w-xl rounded-xl bg-black" />}
          <p className="mt-2 text-xs text-zinc-500">
            {video.key === "vsl-vyron-steam" && "Passa no monitor da tela Vyron Steam e libera o botão depois de assistir."}
            {video.key === "tutorial-celular" && "Botão Tutorial na tela Jogar no celular (aparece quando há vídeo)."}
            {video.key === "tutorial-multiplayer" && "Tutorial do Multiplayer. Sem link, volta o vídeo embutido atual."}
          </p>
        </section>
      ))}
      <button type="button" className={primaryBtn} onClick={() => void save({ ...content, videos: drafts }, "Vídeos atualizados")}>
        Salvar vídeos
      </button>
    </div>
  );
}

function Announcement({ content, save }: { content: AdminContent; save: Save }) {
  const [draft, setDraft] = useState<AdminAnnouncement>(
    content.announcement ?? { id: "aviso-geral", title: "", body: "", linkLabel: "", linkHref: "", active: true },
  );
  useEffect(() => {
    if (content.announcement) setDraft(content.announcement);
  }, [content.announcement]);

  return (
    <section className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-extrabold">Aviso pra todo mundo</h2>
          <p className="text-sm text-zinc-400">Aparece no topo do Vyron pra todas as pessoas. Cada um pode fechar o seu.</p>
        </div>
        <Toggle checked={draft.active} text={draft.active ? "No ar" : "Fora do ar"}
          onChange={(v) => setDraft({ ...draft, active: v })} />
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div><label className={label}>Título</label>
          <input className={input} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="Ex.: Manutenção hoje às 22h" /></div>
        <div><label className={label}>Texto</label>
          <input className={input} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} placeholder="Ex.: O multiplayer volta em 30 minutos." /></div>
        <div><label className={label}>Botão (opcional)</label>
          <input className={input} value={draft.linkLabel} onChange={(e) => setDraft({ ...draft, linkLabel: e.target.value })} placeholder="Ex.: Ver a Loja" /></div>
        <div><label className={label}>Link do botão</label>
          <input className={input} value={draft.linkHref} onChange={(e) => setDraft({ ...draft, linkHref: e.target.value })} placeholder="/loja ou https://…" /></div>
      </div>
      {(draft.title || draft.body) && (
        <div className="mt-4 rounded-xl border border-violet-400/30 bg-violet-500/10 p-3 text-sm">
          <span className="font-extrabold">{draft.title}</span>
          {draft.body && <span className="text-zinc-300"> — {draft.body}</span>}
          {draft.linkLabel && <span className="ml-2 font-bold text-violet-300 underline">{draft.linkLabel}</span>}
        </div>
      )}
      <div className="mt-4 flex gap-2">
        <button type="button" className={primaryBtn} disabled={!draft.title.trim()}
          onClick={() => void save({ ...content, announcement: { ...draft, id: draft.id || "aviso-geral" } },
            draft.active ? "Aviso publicado" : "Aviso salvo fora do ar")}>
          <Megaphone className="size-4" /> Publicar aviso
        </button>
        {content.announcement && (
          <button type="button" className={cn(ghostBtn, "text-red-300")}
            onClick={() => void save({ ...content, announcement: null }, "Aviso apagado")}>
            Apagar aviso
          </button>
        )}
      </div>
    </section>
  );
}
