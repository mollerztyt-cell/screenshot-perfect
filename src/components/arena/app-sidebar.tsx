import { Link, useLocation } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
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
  Plug,
  ShoppingBag,
  Smartphone,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "sonner";
import Image from "@/components/arena/image";
import { currentUser } from "@/lib/data";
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
  | "/loja"
  | "/indique";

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
  { href: "/loja", label: "Loja", icon: ShoppingBag, dot: true },
];

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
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
      onClick={flashPress}
      className={cn(
        "relative flex items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary border px-2.5 py-2 text-sm font-semibold whitespace-nowrap",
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
    </Link>
  );
}

export function AppSidebar() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const navRef = useRef<HTMLElement>(null);
  const [selection, setSelection] = useState<{ top: number; left: number; width: number; height: number } | null>(null);

  // One persistent indicator follows the active route. Layout offsets ignore
  // press transforms, keeping the selection aligned even during a click.
  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const active = nav.querySelector<HTMLAnchorElement>('a[aria-current="page"]');
    if (!active) {
      setSelection(null);
      return;
    }
    const measure = () => {
      const next = {
        top: active.offsetTop,
        left: active.offsetLeft,
        width: active.offsetWidth,
        height: active.offsetHeight,
      };
      if (!next.width || !next.height) return;
      setSelection((previous) =>
        previous && previous.top === next.top && previous.left === next.left &&
        previous.width === next.width && previous.height === next.height
          ? previous : next,
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(nav);
    observer.observe(active);
    for (const group of nav.children) {
      if (!group.hasAttribute("data-vyron-selection")) observer.observe(group);
    }
    return () => observer.disconnect();
  }, [pathname]);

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
            src="/images/vyron-logo.png"
            alt=""
            width={84}
            height={84}
            className="relative rounded-full"
            priority
          />
        </Link>
      </div>

      <nav
        ref={navRef}
        aria-label="Navegação principal"
        data-selection-ready={selection ? "true" : undefined}
        className="no-scrollbar relative -mx-2 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-2"
      >
        {selection && (
          <span
            aria-hidden="true"
            data-vyron-selection
            style={selection}
          />
        )}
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

      <Popover><PopoverTrigger asChild><button type="button" className="mt-3 flex items-center gap-3 shrink-0 rounded-xl border border-white/15 bg-white/[0.05] p-2.5 text-left hover:bg-secondary/50"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#2a3f8f] text-sm font-bold ring-2 ring-primary/30">
          {currentUser.initial}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm font-bold">
          {currentUser.name}
          <span className="font-medium text-muted-foreground">#{currentUser.tag}</span>
        </span>
        <ChevronsUpDown className="size-4 text-muted-foreground" aria-hidden="true" />
        <span className="sr-only">Abrir menu da conta</span>
      </button></PopoverTrigger>
      <PopoverContent side="top" align="start" className="w-56 rounded-xl border border-white/10 bg-[#100d19] p-2">
        <div className="flex items-center gap-3 border-b border-white/10 p-3"><span className="flex size-10 items-center justify-center rounded-full bg-blue-900 font-bold">{currentUser.initial}</span><div><p className="font-bold">{currentUser.name}</p><p className="text-xs text-muted-foreground">#{currentUser.tag}</p></div></div>
        <Link to="/perfil" className="mt-2 flex items-center gap-3 rounded-lg bg-violet-900/50 p-3 text-sm font-bold"><UserCircle className="size-4"/> Meu perfil</Link>
        <button onClick={()=>toast("Configurações em breve")} className="flex w-full items-center gap-3 rounded-lg p-3 text-sm hover:bg-white/10"><Settings className="size-4"/> Configurações</button>
        <button onClick={()=>toast("Suporte ainda não conectado")} className="flex w-full items-center gap-3 rounded-lg p-3 text-sm hover:bg-white/10"><Headphones className="size-4"/> Suporte</button>
        <button onClick={()=>toast("Nenhuma sessão autenticada")} className="flex w-full items-center gap-3 border-t border-white/10 p-3 text-sm text-red-300"><LogOut className="size-4"/> Sair</button>
      </PopoverContent></Popover>
    </aside>
  );
}
