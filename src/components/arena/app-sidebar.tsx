import { Link, useLocation } from "@tanstack/react-router";
import {
  ChevronsUpDown,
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

  return (
    <Link
      to={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary border px-2.5 py-2 text-sm font-semibold whitespace-nowrap transition-[background-color,border-color,color,scale] duration-150 ease-out motion-reduce:transition-none",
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

      <button
        type="button"
        onClick={() =>
          toast(`${currentUser.name}#${currentUser.tag}`, {
            id: "account",
            description: "Menu da conta em breve.",
          })
        }
        className="mt-3 flex items-center gap-3 shrink-0 rounded-xl border border-white/15 bg-white/[0.05] p-2.5 text-left hover:bg-secondary/50"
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
      </button>
    </aside>
  );
}
