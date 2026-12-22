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
import { useEffect, type ReactNode } from "react";
import { AppSidebar } from "@/components/arena/app-sidebar";
import { Starfield } from "@/components/arena/starfield";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { Gamepad2, Check } from "lucide-react";
import { padKindLabel, useGamepads, rumble } from "@/components/arena/controller/use-gamepads";
import { playConnectSound } from "@/components/arena/controller/connect-sound";
import { reportLovableError } from "@/lib/lovable-error-reporting";
import { getLastTab, getSettings, recordLastTab } from "@/lib/settings";
import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold">404</h1>
        <h2 className="mt-4 text-xl font-semibold">Página não encontrada</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          A página que você procura não existe ou foi movida.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground"
        >
          Voltar ao início
        </Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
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
          className="mt-6 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground"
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
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;600;700&display=swap",
      },
      { rel: "icon", href: "/vyron-icone-512.png", type: "image/png" },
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
  useGamepads({
    onConnect: (pad) => {
      void rumble(pad.index);
      const settings = getSettings();
      if (settings.interfaceSounds) playConnectSound();
      if (!settings.notifications) return;
      toast.custom(() => (
        <div role="status" className="vyron-pad-slide flex w-[min(340px,calc(100vw-32px))] items-center gap-3 rounded-2xl border border-violet-400/30 bg-[#14101f] p-4 text-white shadow-2xl">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-violet-500/20 text-violet-300"><Gamepad2 className="size-7" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">Controle conectado</p>
            <p className="mt-1 truncate text-xs text-white/60">{padKindLabel[pad.kind]}</p>
          </div>
          <Check className="size-5 shrink-0 text-emerald-400" />
        </div>
      ), { position: "bottom-right", duration: 3500, id: "vyron-pad-" + pad.index });
    },
  });
  return <style>{`@keyframes vyron-pad-slide-in { from { transform: translateX(110%); opacity: 0; } to { transform: translateX(0); opacity: 1; } } .vyron-pad-slide { animation: vyron-pad-slide-in 420ms cubic-bezier(.2,.8,.2,1) both; } @media (prefers-reduced-motion: reduce) { .vyron-pad-slide { animation: none; } }`}</style>;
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
  const standaloneComfort = useLocation({ select: (location) => location.pathname === "/loja" && (location.search as Record<string, unknown>).produto === "comfort" });
  const bigPicture = pathname === "/big-picture";

  return (
    <QueryClientProvider client={queryClient}>
      <Starfield />
      {pathname !== "/controle" && !bigPicture && <GlobalControllerNotice />}
      <div className="relative z-10 flex h-dvh overflow-hidden">
        {!standaloneComfort && !bigPicture && <AppSidebar />}
        <main
          data-scroll-restoration-id="vyron-main"
          className={
            bigPicture
              ? "relative min-w-0 flex-1 overflow-hidden"
              : "relative min-w-0 flex-1 overflow-y-auto overscroll-y-contain"
          }
        >
          <div key={pathname} className="page-in min-h-full">
            <Outlet />
          </div>
        </main>
      </div>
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
