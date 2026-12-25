import { useEffect, useState } from "react";
import {
  isAdminEmail,
  getStoredSession,
  getValidSession,
  supabaseConfigured,
  supabaseRest,
} from "./supabase";

/**
 * Conteúdo que o painel admin controla: banners do Início, jogos que
 * entram/saem do catálogo, vídeos (VSL e tutoriais) e aviso geral.
 *
 * Fonte da verdade com Supabase ligado: as tabelas (RLS libera leitura
 * pública do que está ativo e escrita só da conta admin). Sem Supabase
 * (ou offline), vale a cópia local — é assim que o modo local de
 * desenvolvimento enxerga as edições na hora.
 */
export type AdminBanner = {
  id: string;
  title: string;
  subtitle: string;
  cta: string;
  href: string;
  artUrl: string;
  position: string;
  sortOrder: number;
  active: boolean;
};

export type CatalogOverride = {
  id: string;
  consoleKey: string;
  /** "add" põe jogo novo; "hide" tira um jogo do catálogo pelo nome. */
  action: "add" | "hide";
  title: string;
  coverUrl: string;
  /** Link direto do arquivo no armazenamento do próprio Vyron. */
  downloadUrl?: string;
  badge: "Grátis" | "Stars Pack";
  active: boolean;
};

export type AdminVideo = { key: string; title: string; url: string; active: boolean };

export type AdminAnnouncement = {
  id: string;
  title: string;
  body: string;
  linkLabel: string;
  linkHref: string;
  active: boolean;
};

export type AdminContent = {
  banners: AdminBanner[];
  /** true = só os banners do painel; false = painel primeiro, depois os de fábrica. */
  bannersReplace: boolean;
  catalogOverrides: CatalogOverride[];
  videos: AdminVideo[];
  announcement: AdminAnnouncement | null;
};

export const VIDEO_KEYS = [
  { key: "vsl-vyron-steam", title: "VSL do Vyron Steam" },
  { key: "tutorial-celular", title: "Tutorial Jogar no celular" },
  { key: "tutorial-multiplayer", title: "Tutorial do Multiplayer" },
] as const;

export const defaultAdminContent: AdminContent = {
  banners: [],
  bannersReplace: false,
  catalogOverrides: [],
  videos: VIDEO_KEYS.map((v) => ({ ...v, url: "", active: true })),
  announcement: null,
};

const STORAGE_KEY = "vyron.admin.content.v1";
const CONTENT_EVENT = "vyron:admin-content-changed";

function parseContent(raw: string | null): AdminContent {
  if (!raw) return defaultAdminContent;
  try {
    const saved = JSON.parse(raw) as Partial<AdminContent>;
    return {
      banners: Array.isArray(saved.banners) ? saved.banners : [],
      bannersReplace: saved.bannersReplace === true,
      catalogOverrides: Array.isArray(saved.catalogOverrides) ? saved.catalogOverrides : [],
      videos: VIDEO_KEYS.map((v) => {
        const found = Array.isArray(saved.videos)
          ? saved.videos.find((item) => item.key === v.key)
          : undefined;
        return found ? { ...v, url: found.url ?? "", active: found.active !== false } : { ...v, url: "", active: true };
      }),
      announcement: saved.announcement ?? null,
    };
  } catch {
    return defaultAdminContent;
  }
}

let cached: AdminContent | null = null;

export function getAdminContent(): AdminContent {
  if (cached) return cached;
  if (typeof window === "undefined") return defaultAdminContent;
  try {
    cached = parseContent(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    cached = defaultAdminContent;
  }
  return cached;
}

export function setAdminContent(next: AdminContent) {
  cached = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* storage cheio/bloqueado: vale nesta sessão */
    }
    window.dispatchEvent(new Event(CONTENT_EVENT));
  }
}

export function videoUrl(content: AdminContent, key: string): string {
  const video = content.videos.find((v) => v.key === key);
  return video?.active ? video.url.trim() : "";
}

/* ---------- Supabase: leitura pública + escrita admin ---------- */

type BannerRow = {
  id: string; title: string; subtitle: string; cta: string; href: string;
  art_url: string; position: string; sort_order: number; active: boolean;
};
type OverrideRow = {
  id: string; console_key: string; action: "add" | "hide"; title: string;
  cover_url: string; download_url?: string | null; url?: string | null;
  badge: "Grátis" | "Stars Pack"; active: boolean;
};
type VideoRow = { key: string; title: string; url: string; active: boolean };
type AnnouncementRow = {
  id: string; title: string; body: string; link_label: string; link_href: string; active: boolean;
};

let remoteLoaded = false;

/** Busca o conteúdo publicado e atualiza a cópia local. Falha = fica o local. */
export async function refreshAdminContent(force = false): Promise<AdminContent> {
  if (!supabaseConfigured || (remoteLoaded && !force)) return getAdminContent();
  try {
    const [banners, overrides, videos, announcements, settings] = await Promise.all([
      supabaseRest<BannerRow[]>("home_banners?select=*&order=sort_order.asc", { auth: false }),
      supabaseRest<OverrideRow[]>("catalog_overrides?select=*", { auth: false }),
      supabaseRest<VideoRow[]>("site_videos?select=*", { auth: false }),
      supabaseRest<AnnouncementRow[]>(
        "announcements?select=*&order=updated_at.desc&limit=1",
        { auth: false },
      ),
      supabaseRest<Array<{ key: string; value: unknown }>>(
        "site_settings?select=key,value&key=eq.banners_replace",
        { auth: false },
      ),
    ]);
    remoteLoaded = true;
    const next: AdminContent = {
      banners: banners.map((b) => ({
        id: b.id, title: b.title, subtitle: b.subtitle, cta: b.cta, href: b.href,
        artUrl: b.art_url, position: b.position, sortOrder: b.sort_order, active: b.active,
      })),
      bannersReplace: settings[0]?.value === true,
      catalogOverrides: overrides.map((o) => ({
        id: o.id, consoleKey: o.console_key, action: o.action, title: o.title,
        coverUrl: o.cover_url, downloadUrl: o.download_url || o.url || undefined,
        badge: o.badge, active: o.active,
      })),
      videos: VIDEO_KEYS.map((v) => {
        const row = videos.find((item) => item.key === v.key);
        return { key: v.key, title: v.title, url: row?.url ?? "", active: row?.active !== false };
      }),
      announcement: announcements[0]
        ? {
            id: announcements[0].id, title: announcements[0].title, body: announcements[0].body,
            linkLabel: announcements[0].link_label, linkHref: announcements[0].link_href,
            active: announcements[0].active,
          }
        : null,
    };
    setAdminContent(next);
    return next;
  } catch {
    return getAdminContent();
  }
}

/**
 * Grava no Supabase (só a conta admin passa no RLS). Sem sessão admin,
 * fica só local — o painel avisa qual dos dois aconteceu.
 */
export async function publishAdminContent(
  previous: AdminContent,
  next: AdminContent,
): Promise<"supabase" | "local"> {
  setAdminContent(next);
  const session = await getValidSession();
  if (!supabaseConfigured || !session) return "local";

  const upsert = (table: string, rows: unknown[]) =>
    rows.length
      ? supabaseRest(table, {
          method: "POST",
          body: rows,
          prefer: "resolution=merge-duplicates,return=minimal",
        })
      : Promise.resolve();
  const removeMissing = async (table: string, before: string[], after: string[]) => {
    const gone = before.filter((id) => !after.includes(id));
    if (gone.length) {
      await supabaseRest(`${table}?id=in.(${gone.map((id) => `"${id}"`).join(",")})`, {
        method: "DELETE",
        prefer: "return=minimal",
      });
    }
  };

  await upsert("home_banners", next.banners.map((b) => ({
    id: b.id, title: b.title, subtitle: b.subtitle, cta: b.cta, href: b.href,
    art_url: b.artUrl, position: b.position, sort_order: b.sortOrder, active: b.active,
  })));
  await removeMissing("home_banners", previous.banners.map((b) => b.id), next.banners.map((b) => b.id));

  await upsert("catalog_overrides", next.catalogOverrides.map((o) => ({
    id: o.id, console_key: o.consoleKey, action: o.action, title: o.title,
    cover_url: o.coverUrl, badge: o.badge, active: o.active,
    ...(o.downloadUrl ? { download_url: o.downloadUrl } : {}),
  })));
  await removeMissing(
    "catalog_overrides",
    previous.catalogOverrides.map((o) => o.id),
    next.catalogOverrides.map((o) => o.id),
  );

  await upsert("site_videos", next.videos);
  await upsert("site_settings", [{ key: "banners_replace", value: next.bannersReplace }]);

  if (next.announcement) {
    await upsert("announcements", [{
      id: next.announcement.id, title: next.announcement.title, body: next.announcement.body,
      link_label: next.announcement.linkLabel, link_href: next.announcement.linkHref,
      active: next.announcement.active,
    }]);
  } else if (previous.announcement) {
    await supabaseRest(`announcements?id=eq.${previous.announcement.id}`, {
      method: "DELETE",
      prefer: "return=minimal",
    });
  }
  remoteLoaded = true;
  return "supabase";
}

/** Hook: conteúdo atual, reagindo a edições e à busca inicial no Supabase. */
export function useAdminContent(): AdminContent {
  const [content, setContent] = useState<AdminContent>(() => getAdminContent());
  useEffect(() => {
    const sync = () => setContent(getAdminContent());
    sync();
    void refreshAdminContent().then(sync);
    window.addEventListener(CONTENT_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CONTENT_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return content;
}

/** Última conta que o banco conferiu neste PC. */
export const ACCESS_CHECKED_KEY = "vyron.access.conta";
const ACCOUNT_PRODUCTS = ["vyron", "infinity", "comfort", "mobile", "vyron-steam", "licenca"];

/**
 * O que a conta logada comprou vira as flags que o app já lê
 * (vyron.owned.* / Comfort). O banco manda: o que não está nele sai daqui,
 * inclusive compra de teste antiga. Devolve false, sem mexer em nada, se
 * não deu pra conferir (sem internet, por exemplo).
 */
export async function syncEntitlementsToLocal(): Promise<boolean> {
  const session = await getValidSession();
  if (!supabaseConfigured || !session || typeof window === "undefined") return false;
  const email = session.user.email?.trim().toLowerCase() ?? "";
  const onTime = (until?: string | null) => !until || new Date(until).getTime() > Date.now();
  const owned = new Set<string>();
  try {
    const rows = await supabaseRest<
      Array<{ product_id: string; active: boolean; expires_at: string | null }>
    >(`entitlements?select=product_id,active,expires_at&user_id=eq.${session.user.id}`);
    for (const row of rows) if (row.active && onTime(row.expires_at)) owned.add(row.product_id);
    if (email && (await boughtSteamBefore(email, onTime))) owned.add("vyron-steam");
  } catch {
    return false;
  }
  // Admin nunca fica trancado do lado de fora do próprio Vyron: tudo liberado.
  if (isAdminEmail(email)) for (const id of ACCOUNT_PRODUCTS) owned.add(id);
  // O Infinity leva tudo do Legacy ("vyron").
  if (owned.has("infinity")) owned.add("vyron");
  // Trocou de conta enquanto conferia: esta resposta é da outra.
  if (getStoredSession()?.user.id !== session.user.id) return false;
  try {
    for (const id of ACCOUNT_PRODUCTS) {
      const key = id === "comfort" ? "vyron.comfortOwned" : `vyron.owned.${id}`;
      if (owned.has(id)) window.localStorage.setItem(key, "1");
      else window.localStorage.removeItem(key);
    }
    window.localStorage.setItem(ACCESS_CHECKED_KEY, session.user.id);
  } catch {
    return false;
  }
  window.dispatchEvent(new Event("vyron:owned-changed"));
  window.dispatchEvent(new Event("vyron:comfort-changed"));
  return true;
}

/**
 * Cliente antigo (vyron_purchases): compra paga e no prazo, com o e-mail da
 * sessão, vale o Vyron Steam. O RLS deixa cada um ler só a própria compra;
 * a conferência do e-mail aqui é a segunda trava.
 */
async function boughtSteamBefore(
  email: string,
  onTime: (until?: string | null) => boolean,
): Promise<boolean> {
  const pattern = encodeURIComponent(email.replace(/[\\%_]/g, "\\$&"));
  type Bought = {
    customer_email: string | null;
    payment_status: string | null;
    access_expires_at?: string | null;
  };
  const read = (columns: string) =>
    supabaseRest<Bought[]>(`vyron_purchases?select=${columns}&customer_email=ilike.${pattern}`);
  const missing = (error: unknown) =>
    error instanceof Error && /does not exist|schema cache|permission denied/i.test(error.message);
  let rows: Bought[];
  try {
    rows = await read("customer_email,payment_status,access_expires_at").catch((error: unknown) => {
      if (missing(error)) return read("customer_email,payment_status");
      throw error;
    });
  } catch (error) {
    if (missing(error)) return false; // banco sem a tabela de clientes antigos
    throw error;
  }
  return rows.some(
    (row) =>
      row.customer_email?.trim().toLowerCase() === email &&
      row.payment_status?.trim().toLowerCase() === "paid" &&
      onTime(row.access_expires_at),
  );
}
