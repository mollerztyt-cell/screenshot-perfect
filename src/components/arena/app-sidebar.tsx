import { Link, useLocation } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  ChevronsUpDown,
  UserCircle, Settings, Headphones, LogOut,
  Cpu,
  Download,
  Gamepad2,
  Gift,
  House,
  Library,
  Monitor,
  MonitorPlay,
  Plug,
  ShoppingBag,
  Smartphone,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "sonner";
import Image from "@/components/arena/image";
import { IdentityAvatar } from "@/components/arena/identity-avatar";
import { useProfileIdentity } from "@/lib/profile";
import { DOWNLOAD_TOTAL_MB, useDownload } from "@/lib/download-store";
import { unlockBigPictureAudio } from "@/lib/big-picture-audio";
import { useFriendsState } from "@/lib/friends";
import { preloadBigPictureIntro } from "@/lib/big-picture-intro";
import { cn } from "@/lib/utils";

type RoutePath =
  | "/"
  | "/meus-jogos"
  | "/consoles"
  | "/multiplayer"
  | "/celular"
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

const playNav: NavItem[] = [
  { href: "/", label: "Início", icon: House },
  { href: "/meus-jogos", label: "Meus jogos", icon: Library },
  { href: "/consoles", label: "Consoles", icon: Monitor },
  { href: "/multiplayer", label: "Multiplayer", icon: Gamepad2, badge: "NOVO" },
  { href: "/celular", label: "Jogar no celular", icon: Smartphone, badge: "BETA" },
  { href: "/amigos", label: "Amigos", icon: Users },
  { href: "/conexoes", label: "Conexões", icon: Plug },
  { href: "/downloads", label: "Downloads", icon: Download },
];

const systemNav: NavItem[] = [
  { href: "/emuladores", label: "Emuladores", icon: Cpu },
  { href: "/controle", label: "Controle", icon: Gamepad2 },
  { href: "/big-picture", label: "Big Picture", icon: MonitorPlay },
  { href: "/loja", label: "Loja", icon: ShoppingBag, dot: true },
];

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  const download = useDownload();
  const friends = useFriendsState();
  const friendRequests = item.href === "/amigos" ? friends.incoming.length : 0;
  const downloadPct =
    item.href === "/downloads" && download.active
      ? Math.floor((download.downloadedMb / DOWNLOAD_TOTAL_MB) * 100)
      : null;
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

  return (
    <Link
      to={item.href}
      aria-current={active ? "page" : undefined}
      data-pressed={pressed ? "true" : undefined}
      // Big Picture: pré-carrega a intro (vídeo pesado) já no hover/foco,
      // sem esperar o clique; com a intro desligada não baixa nada.
      {...(item.href === "/big-picture" ? { preloadDelay: 0 } : {})}
      onMouseEnter={() => {
        if (item.href === "/big-picture") preloadBigPictureIntro();
      }}
      onFocus={() => {
        if (item.href === "/big-picture") preloadBigPictureIntro();
      }}
      onPointerDown={() => {
        if (item.href === "/big-picture") preloadBigPictureIntro();
      }}
      onClick={() => {
        // Gesto real de abrir o Big Picture: destrava o áudio aqui,
        // sincronamente, pra intro tocar com som (na prévia/iframe o
        // gesto não conta mais quando a intro monta).
        if (item.href === "/big-picture") {
          preloadBigPictureIntro();
          unlockBigPictureAudio();
        }
        flashPress();
      }}
      className={cn(
        "relative flex items-center gap-2 overflow-hidden rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary border px-2.5 py-2 text-sm font-semibold whitespace-nowrap",
        active
          ? "border-primary bg-sidebar-accent text-sidebar-accent-foreground"
          : "border-transparent text-sidebar-foreground hover:bg-secondary hover:text-foreground",
      )}
    >
      <span className="relative">
        <Icon
          className={cn("size-4", active ? "text-primary" : "text-muted-foreground")}
          aria-hidden="true"
        />
        {item.dot && (
          <span className="absolute -top-1 -right-1 size-1.5 rounded-full bg-destructive" />
        )}
      </span>
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      {item.badge === "NOVO" && (
        <span className="rounded bg-destructive px-1.5 py-0.5 text-[10px] leading-none font-bold text-destructive-foreground">
          NOVO
        </span>
      )}
      {item.badge === "BETA" && (
        <span className="rounded-full bg-gold px-2 py-1 text-[10px] leading-none font-bold tracking-wide text-background">
          BETA
        </span>
      )}
      {friendRequests > 0 && (
        <span
          aria-label={`${friendRequests} ${friendRequests === 1 ? "pedido de amizade" : "pedidos de amizade"}`}
          className="grid min-h-5 min-w-5 shrink-0 place-items-center rounded-full bg-red-500 px-1 text-[11px] leading-none font-black text-white"
        >
          {friendRequests}
        </span>
      )}
      {downloadPct !== null && (
        <>
          <span className="text-xs font-bold text-violet-300 tabular-nums">
            {downloadPct}%
          </span>
          <span
            aria-hidden="true"
            className="absolute bottom-0 left-0 h-[3px] bg-violet-500 transition-[width] duration-1000 ease-linear"
            style={{ width: `${downloadPct}%` }}
          />
        </>
      )}
    </Link>
  );
}

export function AppSidebar() {
  const identity = useProfileIdentity();
  const [accountOpen, setAccountOpen] = useState(false);
  const pathname = useLocation({ select: (location) => location.pathname });
  const isActive = (href: RoutePath) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <aside className="relative z-10 hidden w-[235px] shrink-0 flex-col border-r border-sidebar-border bg-sidebar/90 px-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] backdrop-blur md:flex">
      <div className="flex justify-center pt-3 pb-4">
        <Link to="/" aria-label="Vyron, ir para o início" className="relative">
          <span
            className="absolute inset-2 rounded-full bg-primary/30 blur-2xl"
            aria-hidden="true"
          />
          <Image
            src="/images/vyron-logo-v.webp"
            alt=""
            width={84}
            height={84}
            className="relative rounded-full"
            priority
          />
        </Link>
      </div>

      <nav
        aria-label="Navegação principal"
        className="no-scrollbar -mx-2 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-2"
      >
        <div className="flex flex-col gap-0.5">
          <p className="px-3 pb-1 text-xs font-medium text-muted-foreground">Jogar</p>
          {playNav.map((item) => (
            <NavLink key={item.href} item={item} active={isActive(item.href)} />
          ))}
        </div>
        <div className="flex flex-col gap-0.5">
          <p className="px-3 pb-1 text-xs font-medium text-muted-foreground">Sistema</p>
          {systemNav.map((item) => (
            <NavLink key={item.href} item={item} active={isActive(item.href)} />
          ))}
        </div>
        <div className="mt-auto flex flex-col gap-0.5">
          <NavLink
            item={{ href: "/indique", label: "Indique e ganhe", icon: Gift }}
            active={isActive("/indique")}
          />
        </div>
      </nav>

      <Popover open={accountOpen} onOpenChange={setAccountOpen}><PopoverTrigger asChild><button type="button" className="mt-3 flex items-center gap-3 shrink-0 rounded-xl border border-white/15 bg-white/[0.05] p-2.5 text-left hover:bg-secondary/50"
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
        <Link to="/perfil" onClick={() => setAccountOpen(false)} aria-current={pathname === "/perfil" ? "page" : undefined} className="mt-2 flex items-center gap-3 rounded-lg bg-violet-900/50 p-3 text-sm font-bold"><UserCircle className="size-4"/> Meu perfil</Link>
        <Link to="/configuracoes" onClick={() => setAccountOpen(false)} aria-current={isActive("/configuracoes") ? "page" : undefined} className={cn("flex w-full items-center gap-3 rounded-lg p-3 text-sm", isActive("/configuracoes") ? "bg-violet-900/50 font-bold" : "hover:bg-white/10")}><Settings className="size-4"/> Configurações</Link>
        <Link to="/suporte" onClick={() => setAccountOpen(false)} aria-current={isActive("/suporte") ? "page" : undefined} className={cn("flex w-full items-center gap-3 rounded-lg p-3 text-sm", isActive("/suporte") ? "bg-violet-900/50 font-bold" : "hover:bg-white/10")}><Headphones className="size-4"/> Suporte</Link>
        <button onClick={()=>toast("Nenhuma sessão autenticada")} className="flex w-full items-center gap-3 border-t border-white/10 p-3 text-sm text-red-300"><LogOut className="size-4"/> Sair</button>
      </PopoverContent></Popover>
    </aside>
  );
}
