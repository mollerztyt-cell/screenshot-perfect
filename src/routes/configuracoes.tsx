import { useId } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Bell,
  Crown,
  FolderDown,
  HardDrive,
  Info,
  MonitorPlay,
  MonitorSmartphone,
  Power,
  ShieldCheck,
  SlidersHorizontal,
  UserCircle,
  Volume2,
  type LucideIcon,
} from "lucide-react";
import { useComfort } from "@/lib/comfort";
import { IdentityAvatar } from "@/components/arena/identity-avatar";
import { useProfileIdentity } from "@/lib/profile";
import { pageHead } from "@/lib/metadata";
import {
  updateSettings,
  useSettings,
  VYRON_CHANNEL,
  VYRON_VERSION,
  type VyronSettings,
} from "@/lib/settings";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/configuracoes")({
  component: ConfiguracoesPage,
  head: () =>
    pageHead(
      "Configurações",
      "Preferências do Vyron, sua conta, instalação e informações do launcher.",
    ),
});

const panel = "rounded-2xl border border-white/10 bg-card/70 p-5";

function SectionTitle({ icon: Icon, children }: { icon: LucideIcon; children: string }) {
  return (
    <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold tracking-wide">
      <Icon className="size-4 text-violet-300" aria-hidden="true" />
      {children}
    </h2>
  );
}

function ToggleRow({
  icon: Icon,
  title,
  description,
  checked,
  onChange,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  const descriptionId = useId();
  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-xl px-3 py-2.5 transition-opacity",
        checked ? "bg-white/[0.04] opacity-100" : "bg-black/40 opacity-45",
      )}
    >
      <Icon
        className={cn("size-4 shrink-0", checked ? "text-violet-300" : "text-zinc-500")}
        aria-hidden="true"
      />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold">{title}</span>
        <span id={descriptionId} className="block text-xs text-muted-foreground">
          {description}
        </span>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        aria-describedby={descriptionId}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300",
          checked ? "bg-violet-500" : "bg-zinc-800",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "absolute top-1 size-4 rounded-full transition-all",
            checked ? "left-6 bg-white" : "left-1 bg-zinc-500",
          )}
        />
      </button>
    </div>
  );
}

function WindowsOnlyRow({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-black/40 px-3 py-2.5 opacity-45">
      <Icon className="size-4 shrink-0 text-zinc-500" aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold">{title}</span>
        <span className="block text-xs text-muted-foreground">{description}</span>
      </span>
      <span className="shrink-0 rounded-full border border-white/15 px-2 py-0.5 text-[10px] font-bold tracking-wide text-muted-foreground">
        NO APP WINDOWS
      </span>
    </div>
  );
}

function ConfiguracoesPage() {
  const settings = useSettings();
  const comfort = useComfort();
  const identity = useProfileIdentity();
  const set = (patch: Partial<VyronSettings>) => updateSettings(patch);

  return (
    <div className="mx-auto flex min-h-full w-full max-w-6xl flex-col px-6 py-6 lg:px-8">
      <header className="mb-5">
        <h1 className="text-2xl font-extrabold tracking-tight">Configurações</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Preferências salvas neste navegador. Quando as contas chegarem, elas vão junto com você.
        </p>
      </header>

      <div className="grid flex-1 content-start gap-4 lg:grid-cols-2">
        <section className={panel} aria-label="Geral">
          <SectionTitle icon={SlidersHorizontal}>Geral</SectionTitle>
          <div className="space-y-2">
            <ToggleRow
              icon={Bell}
              title="Notificações do launcher"
              description="Avisos como “controle conectado” no canto da tela."
              checked={settings.notifications}
              onChange={(next) => set({ notifications: next })}
            />
            <ToggleRow
              icon={Volume2}
              title="Sons da interface"
              description="Som curto ao conectar um controle."
              checked={settings.interfaceSounds}
              onChange={(next) => set({ interfaceSounds: next })}
            />
            <ToggleRow
              icon={MonitorSmartphone}
              title="Abrir na última aba"
              description="Ao abrir o Vyron, voltar pra aba que você estava usando."
              checked={settings.openLastTab}
              onChange={(next) => set({ openLastTab: next })}
            />
            <ToggleRow
              icon={MonitorPlay}
              title="Intro do Big Picture"
              description="Vídeo de entrada ao abrir o Big Picture. Desligado entra direto na tela."
              checked={settings.bigPictureIntro}
              onChange={(next) => set({ bigPictureIntro: next })}
            />
          </div>
        </section>

        <section className={panel} aria-label="Conta">
          <SectionTitle icon={UserCircle}>Conta</SectionTitle>
          <div className="flex items-center gap-3">
            <IdentityAvatar
              identity={identity}
              comfortBadge="sm"
              className="size-11 bg-[#2a3f8f] text-base font-bold"
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold">
                {identity.name}
                <span className="font-medium text-muted-foreground">#{identity.tag}</span>
              </span>
              <span className="block text-xs text-muted-foreground">
                Perfil local — login de verdade vem com as contas.
              </span>
            </span>
            <span
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold",
                comfort
                  ? "bg-violet-500/15 text-violet-200"
                  : "bg-black/50 text-zinc-500 opacity-70",
              )}
            >
              <Crown className="size-3.5" aria-hidden="true" />
              Comfort {comfort ? "ativo" : "inativo"}
            </span>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              to="/perfil"
              className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-bold hover:bg-white/10"
            >
              Meu perfil
            </Link>
            <Link
              to="/loja"
              className="rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-violet-400"
            >
              {comfort ? "Ver a Loja" : "Conhecer o Comfort"}
            </Link>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Conta, login e pagamento ainda não estão ligados — chegam junto com o Supabase. Nada
            aqui finge uma sessão que não existe.
          </p>
        </section>

        <section className={panel} aria-label="Instalação">
          <SectionTitle icon={FolderDown}>Instalação</SectionTitle>
          <div className="space-y-2">
            <WindowsOnlyRow
              icon={FolderDown}
              title="Pasta de instalação dos jogos"
              description="Escolher onde os jogos e emuladores ficam no PC."
            />
            <WindowsOnlyRow
              icon={ShieldCheck}
              title="Exceção no antivírus (Defender)"
              description="Evitar que o Windows bloqueie emuladores e downloads."
            />
            <WindowsOnlyRow
              icon={Power}
              title="Iniciar com o Windows"
              description="Abrir o Vyron junto com o PC."
            />
            <WindowsOnlyRow
              icon={HardDrive}
              title="Espaço em disco"
              description="Quanto os jogos instalados estão ocupando."
            />
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            O navegador não enxerga seu PC, então aqui nada é detectado de verdade — essas opções
            nascem no app Windows.
          </p>
        </section>

        <section className={panel} aria-label="Sobre">
          <SectionTitle icon={Info}>Sobre</SectionTitle>
          <p className="text-sm font-bold">
            Vyron Launcher{" "}
            <span className="font-medium text-muted-foreground">
              v{VYRON_VERSION} · {VYRON_CHANNEL}
            </span>
          </p>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Seus jogos, consoles, emuladores e amigos num lugar só. Esta é a prévia web; baixar,
            instalar e jogar de verdade acontece no app Windows.
          </p>
          <p className="mt-3 text-xs text-muted-foreground">
            Dados do catálogo:{" "}
            <a
              href="https://rawg.io"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-foreground"
            >
              RAWG
            </a>
            . Capas e marcas pertencem aos respectivos donos.
          </p>
        </section>
      </div>
    </div>
  );
}
