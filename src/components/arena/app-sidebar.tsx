import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  ChevronsUpDown,
  UserCircle, Settings, Headphones, LogOut, ShieldCheck,
  Cpu,
  Download,
  Gamepad2,
  Gift,
  House,
  Joystick,
  Library,
  MonitorPlay,
  Plug,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Swords,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { leaveAccount } from "@/components/arena/login/login-gate";
import { IdentityAvatar } from "@/components/arena/identity-avatar";
import { useProfileIdentity } from "@/lib/profile";
import {
  DOWNLOAD_COVER,
  DOWNLOAD_GAME_NAME,
  DOWNLOAD_TOTAL_MB,
  useDownload,
} from "@/lib/download-store";
import { unlockBigPictureAudio } from "@/lib/big-picture-audio";
import { useFriendsState } from "@/lib/friends";
import { preloadBigPictureIntro } from "@/lib/big-picture-intro";
import { cn } from "@/lib/utils";
import { hasAdminAccessSync } from "@/lib/supabase";

type RoutePath =
  | "/"
  | "/meus-jogos"
  | "/consoles"
  | "/multiplayer"
  | "/celular"
  | "/vyron-steam"
  | "/amigos"
  | "/conexoes"
  | "/downloads"
  | "/emuladores"
  | "/controle"
  | "/big-picture"
  | "/loja"
  | "/indique"
  | "/configuracoes"
  | "/suporte";

type NavItem = {
  href: RoutePath;
  label: string;
  icon: LucideIcon;
  badge?: "NOVO" | "BETA";
  dot?: boolean;
};

const navGroups: { title: string; items: NavItem[] }[] = [
  {
    title: "Jogar",
    items: [
      { href: "/", label: "Início", icon: House },
      { href: "/meus-jogos", label: "Meus jogos", icon: Library },
      { href: "/consoles", label: "Consoles", icon: Joystick },
      { href: "/multiplayer", label: "Multiplayer", icon: Swords, badge: "NOVO" },
      { href: "/celular", label: "Jogar no celular", icon: Smartphone, badge: "BETA" },
      { href: "/vyron-steam", label: "Vyron Steam", icon: Sparkles, badge: "NOVO" },
    ],
  },
  {
    title: "Comunidade",
    items: [
      { href: "/amigos", label: "Amigos", icon: Users },
      { href: "/loja", label: "Loja", icon: ShoppingBag, dot: true },
    ],
  },
  {
    title: "Sistema",
    items: [
      { href: "/emuladores", label: "Emuladores", icon: Cpu },
      { href: "/controle", label: "Controle", icon: Gamepad2 },
      { href: "/conexoes", label: "Conexões", icon: Plug },
    ],
  },
];

/** Etiquetas NOVO/bolinha somem depois da primeira visita à página. */
const SEEN_KEYS: Partial<Record<RoutePath, string>> = {
  "/multiplayer": "vyron.sidebar.seen.multiplayer",
  "/vyron-steam": "vyron.sidebar.seen.vyron-steam",
  "/loja": "vyron.sidebar.seen.loja",
};

function usePressed() {
  const [pressed, setPressed] = useState(false);
  const releaseFrame = useRef<number | null>(null);
  const releaseTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (releaseFrame.current !== null) window.cancelAnimationFrame(releaseFrame.current);
      if (releaseTimer.current !== null) window.clearTimeout(releaseTimer.current);
    };
  }, []);

  function flashPress() {
    if (releaseFrame.current !== null) window.cancelAnimationFrame(releaseFrame.current);
    if (releaseTimer.current !== null) window.clearTimeout(releaseTimer.current);
    setPressed(true);
    releaseFrame.current = window.requestAnimationFrame(() => {
      releaseFrame.current = window.requestAnimationFrame(() => {
        releaseFrame.current = null;
        releaseTimer.current = window.setTimeout(() => {
          setPressed(false);
          releaseTimer.current = null;
        }, 180);
      });
    });
  }

  return { pressed, flashPress };
}

function Tag({ children }: { children: string }) {
  return (
    <span className="shrink-0 rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] leading-none font-bold text-violet-300">
      {children}
    </span>
  );
}

function NavLink({
  item,
  active,
  seen,
  friendRequests = 0,
}: {
  item: NavItem;
  active: boolean;
  seen: boolean;
  friendRequests?: number;
}) {
  const Icon = item.icon;
  const { pressed, flashPress } = usePressed();
  const showBadge = item.badge === "BETA" || (item.badge === "NOVO" && !seen);
  const showDot = item.dot && !seen;

  return (
    <Link
      to={item.href}
      aria-current={active ? "page" : undefined}
      data-pressed={pressed ? "true" : undefined}
      onClick={flashPress}
      className={cn(
        "sidebar-press relative flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [@media(max-height:819px)]:py-1",
        active
          ? "bg-primary/15 font-semibold text-white"
          : "font-medium text-white/70 hover:bg-white/[0.04] hover:text-white",
      )}
    >
      {active && (
        <span
          aria-hidden="true"
          className="absolute top-2 bottom-2 left-0 w-[3px] rounded-full bg-primary"
        />
      )}
      <span className="relative shrink-0">
        <Icon
          className={cn("size-4", active ? "text-primary" : "text-muted-foreground")}
          aria-hidden="true"
        />
        {showDot && (
          <span className="absolute -top-1 -right-1 size-1.5 rounded-full bg-primary" />
        )}
      </span>
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      {showBadge && item.badge && <Tag>{item.badge}</Tag>}
      {friendRequests > 0 && (
        <span className="grid min-h-5 min-w-5 shrink-0 place-items-center rounded-full bg-red-500 px-1 text-[11px] leading-none font-black text-white">
          {/* aria-label em span sem role é ignorado pelo leitor de tela. */}
          <span aria-hidden="true">{friendRequests}</span>
          <span className="sr-only">
            {friendRequests} {friendRequests === 1 ? "pedido de amizade" : "pedidos de amizade"}
          </span>
        </span>
      )}
    </Link>
  );
}

/**
 * Só o item Amigos assina o estado de amigos: antes cada NavLink
 * chamava useFriendsState e a barra inteira re-renderizava a cada
 * mudança de pedidos/mensagens.
 */
function FriendsNavLink({ item, active, seen }: { item: NavItem; active: boolean; seen: boolean }) {
  const friends = useFriendsState();
  return <NavLink item={item} active={active} seen={seen} friendRequests={friends.incoming.length} />;
}

function DownloadFooter({ active }: { active: boolean }) {
  const download = useDownload();
  const { pressed, flashPress } = usePressed();

  if (!download.active && !download.paused) {
    return (
      <NavLink
        item={{ href: "/downloads", label: "Downloads", icon: Download }}
        active={active}
        seen
      />
    );
  }

  const pct = Math.min(
    100,
    Math.floor((download.downloadedMb / DOWNLOAD_TOTAL_MB) * 100),
  );
  const speedMbS = (download.history[download.history.length - 1] ?? 0) / 8;
  const speedLabel = speedMbS.toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

  return (
    <Link
      to="/downloads"
      aria-current={active ? "page" : undefined}
      aria-label={`Downloads: ${DOWNLOAD_GAME_NAME}, ${pct}%${download.paused ? ", pausado" : ""}`}
      data-pressed={pressed ? "true" : undefined}
      onClick={flashPress}
      className={cn(
        "sidebar-press flex items-center gap-2.5 rounded-xl border border-white/10 p-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [@media(max-height:819px)]:p-1.5",
        active ? "bg-primary/15" : "bg-white/[0.04] hover:bg-white/[0.07]",
      )}
    >
      <img
        src={DOWNLOAD_COVER}
        alt=""
        draggable={false}
        className="h-11 w-8 shrink-0 rounded bg-white/10 object-cover [@media(max-height:819px)]:h-9 [@media(max-height:819px)]:w-7"
      />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-white">
          {DOWNLOAD_GAME_NAME}
        </span>
        <span className="block text-xs text-white/60 tabular-nums">
          {pct}% · {download.paused ? "Pausado" : `${speedLabel} MB/s`}
        </span>
        <span
          aria-hidden="true"
          className="mt-1.5 block h-1 overflow-hidden rounded-full bg-white/10"
        >
          <span
            className="block h-full rounded-full bg-primary transition-[width] duration-1000 ease-linear"
            style={{ width: `${pct}%` }}
          />
        </span>
      </span>
    </Link>
  );
}

function BigPictureButton({ active }: { active: boolean }) {
  const { pressed, flashPress } = usePressed();

  return (
    <Link
      to="/big-picture"
      aria-current={active ? "page" : undefined}
      data-pressed={pressed ? "true" : undefined}
      // Big Picture: pré-carrega a intro (vídeo pesado) já no hover/foco,
      // sem esperar o clique; com a intro desligada não baixa nada.
      preloadDelay={0}
      onMouseEnter={preloadBigPictureIntro}
      onFocus={preloadBigPictureIntro}
      onPointerDown={preloadBigPictureIntro}
      onClick={() => {
        // Gesto real de abrir o Big Picture: destrava o áudio aqui,
        // sincronamente, pra intro tocar com som (na prévia/iframe o
        // gesto não conta mais quando a intro monta).
        preloadBigPictureIntro();
        unlockBigPictureAudio();
        flashPress();
      }}
      className={cn(
        "sidebar-press flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-2.5 py-2.5 text-sm whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [@media(max-height:819px)]:py-1.5",
        active
          ? "bg-primary/15 font-semibold text-white"
          : "bg-white/[0.04] font-medium text-white/80 hover:bg-white/[0.07] hover:text-white",
      )}
    >
      <MonitorPlay
        className={cn("size-4", active ? "text-primary" : "text-muted-foreground")}
        aria-hidden="true"
      />
      Big Picture
    </Link>
  );
}

// Logo do Vyron: a versão animada toca uma vez ao abrir o app (a barra
// lateral não remonta ao trocar de aba) e de novo no hover/foco, sempre
// via <img> com key nova e ?n= pra reiniciar o SVG do começo. Com
// prefers-reduced-motion fica sempre a versão estática.
function VyronLogo() {
  // Até ler a preferência no cliente, mostra a estática: quem pediu menos
  // movimento nunca vê a animação começar.
  const [play, setPlay] = useState(1);

  const replay = () => setPlay((n) => n + 1);
  const animated = play > 0;

  // A repetição troca o ?n= e remonta o <img>: sem pré-carregar a
  // próxima URL, a logo some até o SVG baixar de novo no hover/foco.
  useEffect(() => {
    if (!animated) return;
    const next = new Image();
    next.src = `/images/vyron-logo-animada.svg?n=${play + 1}`;
  }, [animated, play]);

  return (
    <Link
      to="/"
      aria-label="Vyron, ir para o início"
      onMouseEnter={replay}
      onFocus={replay}
      className="flex items-center gap-[10px] rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
    >
      <span className="relative size-11 shrink-0">
        <img src="/images/vyron-logo.svg" alt="" width={44} height={44} draggable={false} className="absolute inset-0 size-11" />
        {animated && (
          <img
            key={play}
            src={`/images/vyron-logo-animada.svg?n=${play}`}
            alt=""
            width={44}
            height={44}
            draggable={false}
            className="absolute inset-0 size-11"
          />
        )}
      </span>
      {/* width/height na proporção do viewBox: sem eles o nome entrava
          com largura 0 e empurrava o layout ao carregar. */}
      <img
        src="/images/vyron-nome.svg"
        alt=""
        width={1454}
        height={237}
        draggable={false}
        className="h-[19px] w-auto shrink-0"
      />
    </Link>
  );
}

export function AppSidebar() {
  const identity = useProfileIdentity();
  const [accountOpen, setAccountOpen] = useState(false);
  const pathname = useLocation({ select: (location) => location.pathname });
  const navigate = useNavigate();
  const isActive = (href: RoutePath) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  // Lido em useEffect (não no render) pra não dar erro de hidratação;
  // até ler, as etiquetas ficam escondidas em vez de piscarem.
  const [seen, setSeen] = useState<Partial<Record<RoutePath, boolean>> | null>(null);
  useEffect(() => {
    const read = () => {
      const next: Partial<Record<RoutePath, boolean>> = {};
      for (const [href, key] of Object.entries(SEEN_KEYS) as [RoutePath, string][]) {
        try {
          if (pathname === href || pathname.startsWith(`${href}/`)) {
            window.localStorage.setItem(key, "1");
            next[href] = true;
          } else {
            next[href] = window.localStorage.getItem(key) === "1";
          }
        } catch {
          next[href] = pathname === href;
        }
      }
      setSeen(next);
    };
    read();
    // Visitar a página em outra aba também apaga a etiqueta aqui.
    window.addEventListener("storage", read);
    return () => window.removeEventListener("storage", read);
  }, [pathname]);

  return (
    <aside className="relative z-10 hidden w-[235px] shrink-0 flex-col border-r border-sidebar-border bg-sidebar/90 px-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] backdrop-blur md:flex [@media(max-height:819px)]:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="flex shrink-0 pt-3 pb-4 [@media(max-height:819px)]:pt-1 [@media(max-height:819px)]:pb-1">
        <VyronLogo />
      </div>

      <nav
        aria-label="Navegação principal"
        className="no-scrollbar -mx-2 flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-2 [@media(max-height:819px)]:gap-2 [@media(max-height:819px)]:py-1"
      >
        {navGroups.map((group) => (
          <div key={group.title} className="flex flex-col gap-0.5">
            <p className="px-3 pb-1 text-xs font-medium text-muted-foreground [@media(max-height:819px)]:pb-0">
              {group.title}
            </p>
            {group.items.map((item) =>
              item.href === "/amigos" ? (
                <FriendsNavLink
                  key={item.href}
                  item={item}
                  active={isActive(item.href)}
                  seen={seen?.[item.href] ?? true}
                />
              ) : (
                <NavLink
                  key={item.href}
                  item={item}
                  active={isActive(item.href)}
                  seen={seen?.[item.href] ?? true}
                />
              ),
            )}
          </div>
        ))}
      </nav>

      <div className="flex shrink-0 flex-col gap-2 pt-3 [@media(max-height:819px)]:gap-1.5 [@media(max-height:819px)]:pt-2">
        <DownloadFooter active={isActive("/downloads")} />
        <BigPictureButton active={isActive("/big-picture")} />

      <Popover open={accountOpen} onOpenChange={setAccountOpen}><PopoverTrigger asChild><button type="button" className="flex items-center gap-3 shrink-0 rounded-xl border border-white/15 bg-white/[0.05] p-2.5 text-left hover:bg-secondary/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [@media(max-height:819px)]:p-1.5"
      >
        <IdentityAvatar identity={identity} comfortBadge="sm" className="size-9 bg-[#2a3f8f] text-sm font-bold ring-2 ring-primary/30" />
        <span className="min-w-0 flex-1 truncate text-sm font-bold">
          {identity.name}
          <span className="font-medium text-muted-foreground">#{identity.tag}</span>
        </span>
        <ChevronsUpDown className="size-4 text-muted-foreground" aria-hidden="true" />
        <span className="sr-only">Abrir menu da conta</span>
      </button></PopoverTrigger>
      <PopoverContent side="top" align="start" className="w-56 rounded-xl border border-white/10 bg-[#100d19] p-2">
        <div className="flex items-center gap-3 border-b border-white/10 p-3"><IdentityAvatar identity={identity} comfortBadge="sm" className="size-10 bg-blue-900 font-bold" /><div className="min-w-0"><p className="truncate font-bold">{identity.name}</p><p className="text-xs text-muted-foreground">#{identity.tag}</p></div></div>
        <Link to="/perfil" onClick={() => setAccountOpen(false)} aria-current={pathname === "/perfil" ? "page" : undefined} className="mt-2 flex items-center gap-3 rounded-lg bg-violet-900/50 p-3 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"><UserCircle className="size-4"/> Meu perfil</Link>
        <Link to="/configuracoes" onClick={() => setAccountOpen(false)} aria-current={isActive("/configuracoes") ? "page" : undefined} className={cn("flex w-full items-center gap-3 rounded-lg p-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary", isActive("/configuracoes") ? "bg-violet-900/50 font-bold" : "hover:bg-white/10")}><Settings className="size-4"/> Configurações</Link>
        <Link to="/indique" onClick={() => setAccountOpen(false)} aria-current={isActive("/indique") ? "page" : undefined} className={cn("flex w-full items-center gap-3 rounded-lg p-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary", isActive("/indique") ? "bg-violet-900/50 font-bold" : "hover:bg-white/10")}><Gift className="size-4"/> Indique e ganhe</Link>
        {hasAdminAccessSync() && <Link to="/admin" onClick={() => setAccountOpen(false)} aria-current={pathname === "/admin" ? "page" : undefined} className={cn("flex w-full items-center gap-3 rounded-lg p-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary", pathname === "/admin" ? "bg-violet-900/50 font-bold" : "hover:bg-white/10")}><ShieldCheck className="size-4"/> Painel admin</Link>}
        <Link to="/suporte" onClick={() => setAccountOpen(false)} aria-current={isActive("/suporte") ? "page" : undefined} className={cn("flex w-full items-center gap-3 rounded-lg p-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary", isActive("/suporte") ? "bg-violet-900/50 font-bold" : "hover:bg-white/10")}><Headphones className="size-4"/> Suporte</Link>
        <button type="button" onClick={()=>{setAccountOpen(false);leaveAccount();void navigate({to:"/"})}} className="flex w-full items-center gap-3 border-t border-white/10 p-3 text-sm text-red-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"><LogOut className="size-4"/> Sair</button>
      </PopoverContent></Popover>
      </div>
    </aside>
  );
}
