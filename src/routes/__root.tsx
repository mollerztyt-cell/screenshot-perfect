import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useLocation,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { AppSidebar } from "@/components/arena/app-sidebar";
import { GameLaunchHost } from "@/components/arena/moments/moments";
import { LoginGate, useLoginOpen } from "@/components/arena/login/login-gate";
import { Starfield } from "@/components/arena/starfield";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { Gamepad2, Check } from "lucide-react";
import { padKindLabel, useGamepads, useNativeControllers, nativeControllerKinds, rumble } from "@/components/arena/controller/use-gamepads";
import { PadNavigation } from "@/components/arena/controller/pad-navigation";
import { useVyronPresence } from "@/lib/presence";
import { playConnectSound } from "@/components/arena/controller/connect-sound";
import { reportLovableError } from "@/lib/lovable-error-reporting";
import { getLastTab, getSettings, recordLastTab } from "@/lib/settings";
import { useAccessSync, useSteamStart } from "@/components/arena/access/access";
import { useVyronSteamOwned } from "@/lib/vyron-steam";
import { useAdminContent } from "@/lib/admin-content";
import { Megaphone, X } from "lucide-react";
import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold">404</h1>
        <h2 className="mt-4 text-xl font-semibold">Página não encontrada</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          A página que você procura não existe ou foi movida.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Voltar ao início
        </Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  useEffect(() => {
    // No render, o console.error disparava de novo a cada re-render.
    console.error(error);
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold">Esta página não carregou</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Tente novamente ou volte para o início.
        </p>
        <button
          type="button"
          onClick={() => {
            router.invalidate();
            reset();
          }}
          className="mt-6 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Tentar novamente
        </button>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Vyron Launcher" },
      { name: "description", content: "Seus jogos, consoles, emuladores e amigos num lugar só." },
      { property: "og:title", content: "Vyron Launcher" },
      {
        property: "og:description",
        content: "Seus jogos, consoles, emuladores e amigos num lugar só.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#0a0a0c" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://wsrv.nl" },
      { rel: "preconnect", href: "https://images.igdb.com" },
      { rel: "preconnect", href: "https://thumb.wikimedia.org" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;600;700&display=swap",
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className="bg-background">
      <head>
        <HeadContent />
      </head>
      <body className="font-sans antialiased">
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function GlobalControllerNotice() {
  const show = (name: string, id: string) => {
    const settings = getSettings();
    if (settings.interfaceSounds) playConnectSound();
    if (!settings.notifications) return;
    toast.custom(() => (
      <div role="status" className="vyron-pad-slide flex w-[min(340px,calc(100vw-32px))] items-center gap-3 rounded-2xl border border-violet-400/30 bg-[#14101f] p-4 text-white shadow-2xl">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-violet-500/20 text-violet-300"><Gamepad2 className="size-7" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">Controle conectado</p>
          <p className="mt-1 truncate text-xs text-white/60">{name}</p>
        </div>
        <Check className="size-5 shrink-0 text-emerald-400" />
      </div>
    ), { position: "bottom-right", duration: 3500, id });
  };
  // Windows detecta antes do primeiro botão; a Gamepad API segue valendo
  // pros botões, sem repetir o aviso do mesmo controle.
  useNativeControllers({
    onConnect: (pad) => show(pad.name, "vyron-pad-" + pad.id),
  });
  useGamepads({
    onConnect: (pad) => {
      void rumble(pad.index);
      if (nativeControllerKinds().has(pad.kind)) return;
      show(padKindLabel[pad.kind], "vyron-pad-" + pad.index);
    },
  });
  // Animação do toast mora em styles.css (.vyron-pad-slide): o hook
  // re-renderiza a cada mudança de botão/eixo, e o <style> inline era
  // recriado junto mesmo sem nada visual mudar aqui.
  return null;
}

function GlobalAnnouncement() {
  const { announcement } = useAdminContent();
  const [dismissed, setDismissed] = useState<string | null>(() => {
    try { return window.localStorage.getItem("vyron.announcement.dismissed"); } catch { return null; }
  });
  if (!announcement?.active || dismissed === announcement.id + announcement.title) return null;
  const dismiss = () => {
    const key = announcement.id + announcement.title;
    setDismissed(key);
    try { window.localStorage.setItem("vyron.announcement.dismissed", key); } catch { /* ignore */ }
  };
  const external = announcement.linkHref.startsWith("http");
  return (
    <div role="status" className="absolute inset-x-0 top-3 z-40 mx-auto flex w-[min(720px,calc(100%-2rem))] items-center gap-3 rounded-2xl border border-violet-400/30 bg-[#17122b]/95 px-4 py-3 text-sm shadow-2xl backdrop-blur">
      <Megaphone className="size-5 shrink-0 text-violet-300" aria-hidden="true" />
      <p className="min-w-0 flex-1">
        <span className="font-extrabold">{announcement.title}</span>
        {announcement.body && <span className="text-zinc-300"> — {announcement.body}</span>}
        {announcement.linkLabel && announcement.linkHref && (
          external ? (
            <a href={announcement.linkHref} target="_blank" rel="noreferrer" className="ml-2 font-bold text-violet-300 underline">{announcement.linkLabel}</a>
          ) : (
            <Link to={announcement.linkHref as "/"} className="ml-2 font-bold text-violet-300 underline">{announcement.linkLabel}</Link>
          )
        )}
      </p>
      <button type="button" onClick={dismiss} aria-label="Fechar aviso" className="shrink-0 rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white">
        <X className="size-4" />
      </button>
    </div>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
  const pathname = useLocation({ select: (location) => location.pathname });

  // Preferência "abrir na última aba" (Configurações): grava a aba atual e,
  // uma vez por sessão, volta pra ela ao abrir na tela inicial.
  useEffect(() => {
    recordLastTab(pathname);
  }, [pathname]);
  useEffect(() => {
    try {
      if (window.sessionStorage.getItem("vyron.lastTabRestored")) return;
      window.sessionStorage.setItem("vyron.lastTabRestored", "1");
    } catch {
      return;
    }
    if (pathname !== "/" || !getSettings().openLastTab) return;
    const lastTab = getLastTab();
    if (lastTab) void router.navigate({ to: lastTab, replace: true });
    // Só na abertura da sessão; pathname/router aqui são os iniciais.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // O que a conta comprou: confere no banco.
  useAccessSync();
  useSteamStart(pathname);
  // Presença on-line no app inteiro: amigos te veem mesmo fora da aba Amigos.
  useVyronPresence();
  const bigPicture = pathname === "/big-picture";
  // Vyron Steam comprado é outro produto: área própria em tela cheia,
  // sem a lateral do Vyron principal. Sem comprar, a apresentação fica
  // dentro do Vyron, com a lateral normal.
  const { owned: ownsVyronSteam } = useVyronSteamOwned();
  const steamApp = pathname === "/vyron-steam" && ownsVyronSteam;
  // Checkout: página de venda, sem a lateral e sem pedir login.
  const buying = pathname === "/comprar";
  const fullscreen = bigPicture || steamApp || buying;
  // Tela de entrada aberta: o app fica por baixo, sem foco nem clique.
  const loginOpen = useLoginOpen() && pathname !== "/admin" && !buying;

  return (
    <QueryClientProvider client={queryClient}>
      {!fullscreen && (
        <a
          href="#conteudo"
          className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-primary-foreground focus:outline-2 focus:outline-offset-2 focus:outline-primary"
        >
          Pular para o conteúdo
        </a>
      )}
      <Starfield />
      {pathname !== "/controle" && !bigPicture && <GlobalControllerNotice />}
      <div inert={loginOpen} className="relative z-10 flex h-dvh overflow-hidden">
        {!fullscreen && <GlobalAnnouncement />}
        {!fullscreen && <AppSidebar />}
        <main
          id="conteudo"
          tabIndex={-1}
          data-scroll-restoration-id="vyron-main"
          className={
            fullscreen
              ? "relative min-w-0 flex-1 overflow-hidden focus:outline-none"
              : "relative min-w-0 flex-1 overflow-y-auto overscroll-y-contain focus:outline-none"
          }
        >
          <div key={pathname} className="page-in min-h-full">
            <Outlet />
          </div>
        </main>
      </div>
      <GameLaunchHost />
      {/* O Big Picture tem a navegação dele: as duas juntas andariam em dobro. */}
      <LoginGate off={pathname === "/admin" || buying} />
      {(!bigPicture || loginOpen) && <PadNavigation />}
      <Toaster
        theme="dark"
        position="bottom-center"
        duration={2200}
        toastOptions={{
          classNames: {
            toast: "!rounded-xl !border-border !bg-card !font-sans !text-card-foreground",
            description: "!text-muted-foreground",
          },
        }}
      />
    </QueryClientProvider>
  );
}
