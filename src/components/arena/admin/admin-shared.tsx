import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { AdminBanner, AdminContent } from "@/lib/admin-content";
import { heroSlides } from "@/lib/home-banners";

/** Recebe uma função, pra mudar sempre em cima do conteúdo mais novo. */
export type Save = (change: (now: AdminContent) => AdminContent, what: string) => Promise<boolean>;

export type TabId = "geral" | "banners" | "jogos" | "licencas" | "chats" | "videos" | "aviso";

export const PAGES = [
  { href: "/consoles", label: "Consoles" },
  { href: "/loja", label: "Loja" },
  { href: "/celular", label: "Jogar no celular" },
  { href: "/multiplayer", label: "Multiplayer" },
  { href: "/vyron-steam", label: "Vyron Steam" },
  { href: "/big-picture", label: "Big Picture" },
] as const;

export const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

/** Sem acento e sem maiúscula, pra busca achar do jeito que a pessoa digita. */
export const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

/** O banco responde em inglês: traduz os erros que mais aparecem. */
const KNOWN: readonly (readonly [RegExp, string])[] = [
  [/invalid login/i, "E-mail ou senha errados."],
  [/email not confirmed/i, "Confirme o seu e-mail no Supabase antes de entrar."],
  [
    /row-level security|jwt|permission denied/i,
    "O banco recusou. Entre de novo com a conta admin.",
  ],
  [/failed to fetch|networkerror|load failed/i, "Sem internet, ou o banco não respondeu."],
];
export const errorText = (error: unknown, fallback: string) => {
  if (!(error instanceof Error) || !error.message) return fallback;
  return KNOWN.find(([test]) => test.test(error.message))?.[1] ?? error.message;
};

export const when = (date: string | number) =>
  new Date(date).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });

/* ---------- O rodízio do Início, igual ao que o app monta ---------- */

export type Slide = {
  key: string;
  lines: string[];
  subtitle: string;
  cta: string;
  position: string;
  /** Do painel, ou null se veio de fábrica. */
  own: AdminBanner | null;
  art: () => Promise<string>;
};

export const slideOf = (banner: AdminBanner): Slide => ({
  key: banner.id,
  lines: banner.title.split("\n").slice(0, 2),
  subtitle: banner.subtitle,
  cta: banner.cta,
  position: banner.position || "50% center",
  own: banner,
  art: () => Promise.resolve(banner.artUrl.trim()),
});

export const factorySlides: readonly Slide[] = heroSlides.map((slide, index) => ({
  key: `fabrica-${index}`,
  lines: slide.titleLines,
  subtitle: slide.subtitle,
  cta: slide.cta ?? "",
  position: slide.position,
  own: null,
  art: () => slide.art().then((mod) => mod.default),
}));

export const sortedBanners = (content: AdminContent) =>
  [...content.banners].sort((a, b) => a.sortOrder - b.sortOrder);

/** Só o que está no ar, na ordem em que gira. */
export function rotation(content: AdminContent): readonly Slide[] {
  const own = sortedBanners(content)
    .filter((banner) => banner.active && banner.artUrl)
    .map(slideOf);
  return own.length > 0 && content.bannersReplace ? own : [...own, ...factorySlides];
}

/** O endereço da arte. As de fábrica chegam sob demanda. */
export function useArt(slide: Slide): string {
  const { key, art } = slide;
  const own = slide.own?.artUrl.trim();
  const [loaded, setLoaded] = useState({ key: "", url: "" });
  const load = useRef(art);
  load.current = art;
  useEffect(() => {
    if (own !== undefined) return;
    let alive = true;
    load
      .current()
      .then((url) => alive && setLoaded({ key, url }))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [key, own]);
  return own ?? (loaded.key === key ? loaded.url : "");
}

/* ---------- Peças ---------- */

/** A luz de estúdio: vermelha no ar, verde na prévia, apagada fora. */
export function Tally({
  state,
  children,
}: {
  state: "air" | "preview" | "off";
  children: ReactNode;
}) {
  return (
    <span className="pn-tally" data-state={state}>
      <i aria-hidden="true" />
      {children}
    </span>
  );
}

export function Switch({
  checked,
  onChange,
  disabled,
  children,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="pn-switch">
      <span>{children}</span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: ReactNode;
  children: (id: string, hintId: string | undefined) => ReactNode;
}) {
  const id = useId();
  return (
    <div className="pn-field">
      <label htmlFor={id}>{label}</label>
      {children(id, hint ? `${id}-h` : undefined)}
      {hint && <small id={`${id}-h`}>{hint}</small>}
    </div>
  );
}

/** Apagar de vez pede um segundo clique, no mesmo lugar. */
export function ConfirmButton({
  children,
  sure,
  className,
  label,
  onConfirm,
}: {
  children: ReactNode;
  sure: string;
  className?: string;
  label?: string;
  onConfirm: () => void;
}) {
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    if (!asking) return;
    const timer = window.setTimeout(() => setAsking(false), 4000);
    return () => window.clearTimeout(timer);
  }, [asking]);
  return (
    <button
      type="button"
      className={className}
      data-asking={asking ? "" : undefined}
      aria-label={asking ? sure : label}
      onBlur={() => setAsking(false)}
      onClick={() => {
        if (asking) onConfirm();
        setAsking(!asking);
      }}
    >
      {asking ? sure : children}
    </button>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="pn-empty">
      <h3>{title}</h3>
      {children}
    </div>
  );
}
