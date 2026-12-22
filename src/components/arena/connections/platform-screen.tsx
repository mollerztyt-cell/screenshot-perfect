import Image from "@/components/arena/image";
import { ArrowLeft, ExternalLink, X } from "lucide-react";

export type PlatformState = "install" | "connect" | "empty";

export type PlatformInfo = {
  id: string;
  /** Nome da plataforma (Steam, Epic Games…). */
  name: string;
  /** Nome do app oficial (Ubisoft Connect, EA App…). */
  app: string;
  /** Cor do brilho, "r g b". */
  glow: string;
  /** Estado padrão exibido ao abrir a plataforma. */
  state: PlatformState;
  /** Página oficial de download do app. */
  downloadUrl: string;
  /** Página oficial de login da conta (estado "connect"). */
  loginUrl?: string;
  /** Título do estado "connect" (ex.: "Conecte sua conta da Steam"). */
  connectTitle?: string;
  /** Texto do botão do estado "connect" (ex.: "Conectar Steam"). */
  connectLabel?: string;
  /** Nota abaixo do botão no estado "connect". */
  connectNote?: string;
  /** Texto do estado "empty" (conectado, sem jogos instalados). */
  emptyText: string;
};

export const platforms: Record<string, PlatformInfo> = {
  steam: {
    id: "steam",
    name: "Steam",
    app: "Steam",
    glow: "27 140 230",
    state: "connect",
    downloadUrl: "https://store.steampowered.com/about/",
    loginUrl: "https://store.steampowered.com/login/",
    connectTitle: "Conecte sua conta da Steam",
    connectLabel: "Conectar Steam",
    connectNote:
      "O login é feito no site da Steam, e sua senha não passa pelo launcher. Seu perfil da Steam passa a aparecer no seu perfil do Vyron.",
    emptyText:
      "Instale um jogo pela Steam e ele aparece aqui, com capa, pronto para abrir.",
  },
  epic: {
    id: "epic",
    name: "Epic Games",
    app: "Epic Games Launcher",
    glow: "150 150 160",
    state: "connect",
    downloadUrl: "https://store.epicgames.com/pt-BR/download",
    loginUrl: "https://www.epicgames.com/id/login",
    connectTitle: "Conecte sua conta da Epic Games",
    connectLabel: "Conectar Epic Games",
    connectNote:
      "O login é feito no site da Epic Games, e sua senha não passa pelo launcher. Seu perfil da Epic passa a aparecer no seu perfil do Vyron.",
    emptyText:
      "Instale um jogo pela Epic Games e ele aparece aqui, com capa, pronto para abrir.",
  },
  xbox: {
    id: "xbox",
    name: "Xbox",
    app: "Xbox",
    glow: "40 190 70",
    state: "empty",
    downloadUrl: "https://www.xbox.com/pt-BR/apps/xbox-app-for-pc",
    emptyText:
      "Instale um jogo pelo app Xbox e ele aparece aqui, com capa, pronto para abrir.",
  },
  ea: {
    id: "ea",
    name: "EA App",
    app: "EA App",
    glow: "240 60 75",
    state: "empty",
    downloadUrl: "https://www.ea.com/pt-br/ea-app",
    emptyText:
      "Instale um jogo pelo EA App e ele aparece aqui, com capa, pronto para abrir.",
  },
  battle: {
    id: "battle",
    name: "Battle.net",
    app: "Battle.net",
    glow: "40 160 255",
    state: "install",
    downloadUrl: "https://www.blizzard.com/download",
    emptyText:
      "Instale um jogo pelo Battle.net e ele aparece aqui, com capa, pronto para abrir.",
  },
  ubisoft: {
    id: "ubisoft",
    name: "Ubisoft Connect",
    app: "Ubisoft Connect",
    glow: "50 100 255",
    state: "install",
    downloadUrl: "https://www.ubisoft.com/pt-br/ubisoft-connect/download",
    emptyText:
      "Instale um jogo pelo Ubisoft Connect e ele aparece aqui, com capa, pronto para abrir.",
  },
};

const installSteps = [
  {
    title: "Baixe e instale",
    text: "Direto do site oficial, no seu navegador.",
  },
  {
    title: "Entre na sua conta",
    text: "A mesma onde estão os seus jogos.",
  },
  {
    title: "Volte para cá",
    text: "Seus jogos aparecem sem você fazer nada.",
  },
];

export function PlatformScreen({
  platform,
  onBack,
}: {
  platform: PlatformInfo;
  onBack: () => void;
}) {
  const { state } = platform;
  const installed = state !== "install";

  const title =
    state === "install"
      ? `Instale o ${platform.app} para jogar aqui`
      : state === "connect"
        ? (platform.connectTitle ?? `Conecte sua conta ${platform.name}`)
        : "Nenhum jogo instalado ainda";

  const subtitle =
    state === "install"
      ? "Os jogos abrem pelo app oficial. O Vyron reúne tudo aqui, com capa, e você joga com um clique."
      : state === "connect"
        ? "Depois de conectar, todos os seus jogos aparecem aqui, com as capas, para instalar e jogar com um clique."
        : platform.emptyText;

  return (
    <div className="relative isolate flex min-h-[calc(100dvh-3rem)] flex-1 flex-col overflow-hidden">
      {/* Brilho roxo do Vyron à esquerda e da cor da plataforma à direita. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background: `radial-gradient(ellipse 55% 60% at 22% 46%, rgb(139 61 255 / 0.16), transparent 70%), radial-gradient(ellipse 55% 65% at 82% 44%, rgb(${platform.glow} / 0.22), transparent 70%)`,
        }}
      />

      <button
        type="button"
        onClick={onBack}
        className="absolute top-1 left-1 z-10 flex items-center gap-2 rounded-xl bg-white/[0.06] px-3.5 py-2 text-[13px] font-semibold text-white/70 transition hover:bg-white/10 hover:text-white"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Voltar às conexões
      </button>

      <div className="flex flex-1 flex-col items-center justify-center px-6 py-14 text-center">
        <div className="flex items-center gap-5 sm:gap-7">
          <div aria-label="Vyron Comfort" className="flex flex-col items-center gap-1.5">
            <span className="pl-[.17em] text-[clamp(22px,3.4vw,34px)] leading-none font-bold tracking-[.17em] text-white">
              VYRON
            </span>
            <span className="pl-[.32em] text-[10px] font-semibold tracking-[.32em] text-violet-300">
              COMFORT
            </span>
          </div>

          <div aria-hidden="true" className="flex items-center gap-3">
            <span
              className="h-px w-10 sm:w-16"
              style={
                installed
                  ? { background: "linear-gradient(90deg, transparent, rgb(168 122 255 / .8))" }
                  : {
                      backgroundImage:
                        "repeating-linear-gradient(90deg, rgb(255 255 255 / .45) 0 5px, transparent 5px 10px)",
                    }
              }
            />
            <X className={`size-5 ${installed ? "text-white" : "text-white/50"}`} />
            <span
              className="h-px w-10 sm:w-16"
              style={
                installed
                  ? {
                      background: `linear-gradient(90deg, rgb(${platform.glow} / .85), transparent)`,
                    }
                  : {
                      backgroundImage:
                        "repeating-linear-gradient(90deg, rgb(255 255 255 / .45) 0 5px, transparent 5px 10px)",
                    }
              }
            />
          </div>

          <Image
            src={`/images/stores/${platform.id}.png`}
            alt={platform.name}
            width={112}
            height={112}
            priority
            className="size-24 shrink-0 rounded-[26px] object-cover sm:size-28"
            style={{
              boxShadow: `0 14px 44px rgb(${platform.glow} / .45), 0 0 70px rgb(${platform.glow} / .22)`,
            }}
          />
        </div>

        <h2 className="mt-12 max-w-2xl text-3xl font-extrabold tracking-tight text-balance text-white sm:text-4xl">
          {title}
        </h2>
        <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-white/55">{subtitle}</p>

        {state === "install" && (
          <>
            <a
              href={platform.downloadUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-9 flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#8b3dff] to-[#c13dff] px-8 py-4 text-base font-bold text-white shadow-[0_14px_40px_rgb(139_61_255/0.45)] transition hover:-translate-y-0.5 hover:brightness-110"
            >
              Baixar o {platform.app}
              <ExternalLink className="size-4" aria-hidden="true" />
            </a>

            <ol className="mt-12 grid w-full max-w-3xl grid-cols-1 gap-8 text-left sm:grid-cols-3">
              {installSteps.map((step, index) => (
                <li key={step.title}>
                  <span className="text-xl font-extrabold text-violet-400">{index + 1}</span>
                  <p className="mt-2 text-[15px] font-bold text-white">{step.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-white/50">{step.text}</p>
                </li>
              ))}
            </ol>

            <p className="mt-12 flex items-center gap-2.5 text-sm text-white/50">
              <span className="size-2 animate-pulse rounded-full bg-violet-400" aria-hidden="true" />
              Procurando o {platform.app} neste PC
            </p>
          </>
        )}

        {state === "connect" && (
          <>
            <a
              href={platform.loginUrl ?? platform.downloadUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-9 rounded-2xl bg-gradient-to-r from-[#8b3dff] to-[#c13dff] px-8 py-4 text-base font-bold text-white shadow-[0_14px_40px_rgb(139_61_255/0.45)] transition hover:-translate-y-0.5 hover:brightness-110"
            >
              {platform.connectLabel ?? `Conectar ${platform.name}`}
            </a>
            {platform.connectNote && (
              <p className="mt-9 max-w-md text-[13px] leading-relaxed text-white/40">
                {platform.connectNote}
              </p>
            )}
          </>
        )}

        {state === "empty" && (
          <p className="mt-10 flex items-center gap-2.5 text-sm text-white/50">
            <span className="size-2 animate-pulse rounded-full bg-violet-400" aria-hidden="true" />
            Esta tela atualiza sozinha.
          </p>
        )}
      </div>
    </div>
  );
}
