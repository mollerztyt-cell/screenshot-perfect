"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useNavigate } from "@tanstack/react-router";
import { useAccess } from "@/components/arena/access/access";
import { PLANS, planName, planOf } from "@/components/arena/access/plans";
import { toast } from "sonner";
import { Gamepad2, Lock, Menu, Star, VolumeX } from "lucide-react";
import Image, { coverSources } from "@/components/arena/image";
import { rumble, useGamepads } from "@/components/arena/controller/use-gamepads";
import {
  BP_LAUNCH_MS,
  BpHome,
  BpIdle,
  BpKey,
  BpLaunch,
  BpPrompt,
  BpScene,
  consoleLogoFor,
  consoleTint,
  homeConsoleNames,
  type BpHomeItem,
  type BpInput,
  type BpScenery,
  BP_ALL_CONSOLES,
} from "@/components/arena/big-picture/bp-cinema";
import { consoleLogos } from "@/lib/console-logos";
import { assetUrl } from "@/lib/assets";
import { consoleLibraries, consoles, type Game } from "@/lib/data";
import { IdentityAvatar } from "@/components/arena/identity-avatar";
import { useProfileIdentity } from "@/lib/profile";
import { loadInstalledGames, saveInstalledGames, type InstalledGame } from "@/lib/installed-games";
import {
  DOWNLOAD_COVER,
  DOWNLOAD_TOTAL_MB,
  toggleDownloadPaused,
  useDownload,
  DOWNLOAD_GAME_CONSOLE,
  DOWNLOAD_GAME_NAME,
} from "@/lib/download-store";
import {
  BP_KEYBOARD_ROWS,
  BP_SECTIONS,
  BP_SECTION_LABELS,
  BP_HOME_PLAYED_MINUTES,
  bpPadState,
  bpRevealScrollTop,
  cycleSection,
  filterSearchGames,
  homeArtFor,
  wideArtFor,
  isParkedPointer,
  normalizeSearch,
  preloadWindowUrls,
  spatialNext,
  type BpDirection,
  type BpPadAction,
  type BpSection,
} from "@/lib/big-picture";
import {
  loadBigPictureIntro,
  peekBigPictureIntro,
  type BigPictureIntroAssets,
} from "@/lib/big-picture-intro";
import { getSettings, updateSettings, useSettings } from "@/lib/settings";
import {
  bigPictureAudioUnlocked,
  getBigPictureAudioContext,
  unlockBigPictureAudio,
} from "@/lib/big-picture-audio";
import { playBpSound } from "@/lib/big-picture-sounds";
import { cn } from "@/lib/utils";

type BpGame = {
  title: string;
  cover: string;
  console: string;
  badge?: string | undefined;
  installedId?: string | undefined;
  cropTop?: number | undefined;
  wideArt?: string | undefined;
};

const CATALOG_FAVORITES_KEY = "vyron.bigPictureFavorites";
const PAGE_SIZE = 48;
/** Parado por este tempo no Início, a tela vira vitrine. */
const IDLE_AFTER_MS = 60_000;
/** Tempo de cada jogo na vitrine. */
const IDLE_SLIDE_MS = 14_000;

// Pré-carregamento estilo console: capa/arte entra no cache do navegador
// antes de aparecer na tela, então navegar não espera rede.
const preloadedImages = new Set<string>();

function preloadBpImage(src: string | undefined, priority = false) {
  if (!src || typeof window === "undefined") return;
  const url = assetUrl(src);
  if (preloadedImages.has(url)) return;
  preloadedImages.add(url);
  const img = new window.Image();
  img.decoding = "async";
  if (priority) img.fetchPriority = "high";
  // Erro fica marcado como "já tentou": apagar do conjunto fazia
  // capa quebrada (403) ser pedida de novo a cada movimento do foco.
  // A <img> de verdade ainda tenta quando o card aparece.
  img.src = url;
  void img.decode?.().catch(() => {});
}

function preloadBpImages(urls: string[], priorityCount = 0) {
  urls.forEach((url, index) => preloadBpImage(url, index < priorityCount));
}

/** Pré-carrega sem disputar banda com o que está na tela. */
function preloadBpImagesIdle(urls: string[]) {
  if (typeof window === "undefined" || urls.length === 0) return;
  const run = () => preloadBpImages(urls);
  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(run, { timeout: 1500 });
  } else {
    setTimeout(run, 250);
  }
}

function loadCatalogFavorites(): string[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(CATALOG_FAVORITES_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

function relativePlayed(iso?: string): string | null {
  if (!iso) return null;
  const hours = Math.floor((Date.now() - new Date(iso).getTime()) / 3_600_000);
  if (!Number.isFinite(hours) || hours < 0) return null;
  if (hours < 1) return "agora há pouco";
  if (hours < 24) return `há ${hours} h`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "há 1 dia" : `há ${days} dias`;
}

/** Imagem que entra com fade (sem piscar) sobre o fundo escuro. */
function FadeImage({
  src,
  alt = "",
  className,
  priority = false,
}: {
  src: string;
  alt?: string;
  className?: string;
  priority?: boolean;
}) {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => setLoaded(false), [src]);
  return (
    <Image
      src={src}
      alt={alt}
      priority={priority}
      onLoad={() => setLoaded(true)}
      ref={(el) => {
        if (el?.complete && el.naturalWidth > 0) setLoaded(true);
      }}
      className={cn(
        "transition-opacity duration-500 ease-out",
        loaded ? "opacity-100" : "opacity-0",
        className,
      )}
    />
  );
}

function CoverCard({
  game,
  subtitle,
  favorite,
  favId,
  favKey,
  focused = false,
  onSelect,
  onHover,
  large = false,
  hideTitle = false,
  eager = false,
}: {
  game: BpGame;
  subtitle?: string | undefined;
  favorite?: boolean | undefined;
  favId?: string | undefined;
  favKey?: string | undefined;
  // Seleção visual pelo estado (não só :focus do DOM): ao entrar no
  // Big Picture o primeiro jogo já aparece com o anel branco.
  focused?: boolean;
  onSelect: () => void;
  // Sem onHover, passar o mouse não muda o foco (fileira do Início:
  // só controle/teclado move, igual ao modelo de console).
  onHover?: ((event: ReactMouseEvent) => void) | undefined;
  large?: boolean;
  hideTitle?: boolean;
  /** Perto do foco: carrega já (o resto espera a vez, sem travar a tela). */
  eager?: boolean;
}) {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => setLoaded(false), [game.cover]);
  const cropScale = game.cropTop ? 1 / (1 - game.cropTop) : 1;
  return (
    <button
      type="button"
      data-bp
      data-fav-id={favId}
      data-fav-key={favKey}
      onClick={onSelect}
      onMouseEnter={onHover}
      className={cn("group w-full scroll-my-28 text-left outline-none", focused && "relative z-10")}
    >
      <span
        className={cn(
          "relative block aspect-[3/4] overflow-hidden bg-[#101014] ring-white transition-[transform,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-focus:ring-2",
          large ? "rounded-2xl" : "rounded-xl",
          focused ? "scale-[1.035] shadow-2xl shadow-black/70 ring-2" : "scale-100 shadow-none",
        )}
      >
        {/* Placeholder elegante por baixo: a capa entra com fade por
            cima dele, sem piscar nem pular o layout (proporção fixa). */}
        <span
          aria-hidden="true"
          className={cn(
            "bp-skeleton absolute inset-0 transition-opacity duration-500",
            loaded ? "opacity-0" : "opacity-100",
          )}
        />
        <Image
          cover
          src={game.cover}
          alt=""
          priority={eager}
          onLoad={() => setLoaded(true)}
          ref={(el) => {
            if (el?.complete && el.naturalWidth > 0) setLoaded(true);
          }}
          className={cn(
            "absolute inset-0 size-full object-cover transition-opacity duration-500 ease-out",
            loaded ? "opacity-100" : "opacity-0",
          )}
          style={{
            transform: `scale(${cropScale * (loaded ? 1 : 1.04)}) translateY(${
              game.cropTop ? -game.cropTop * 50 : 0
            }%)`,
            transition: "opacity 500ms ease-out, transform 700ms cubic-bezier(0.22,1,0.36,1)",
          }}
        />
        {favorite && (
          <span className="absolute top-2 right-2 flex size-7 items-center justify-center rounded-full bg-black/60">
            <Star className="size-4 fill-amber-300 text-amber-300" aria-hidden="true" />
          </span>
        )}
      </span>
      {!hideTitle && (
        <>
          {/* Altura fixa: título/subtítulo nunca empurram a grade. */}
          <span className="mt-2 block h-5 truncate text-sm leading-5 font-bold text-white">
            {game.title}
          </span>
          <span className="block h-4 truncate text-xs leading-4 text-white/50">
            {subtitle ?? "\u00a0"}
          </span>
        </>
      )}
    </button>
  );
}

export function BigPicture() {
  const settings = useSettings();
  const identity = useProfileIdentity();
  const navigate = useNavigate();
  const { vyron: hasLegacy, infinity: hasInfinity } = useAccess();
  const locked = (platform: string) =>
    !(planOf(platform) === "infinity" ? hasInfinity : hasLegacy);
  const pads = useGamepads({});
  const download = useDownload();
  const rootRef = useRef<HTMLDivElement>(null);

  const [section, setSection] = useState<BpSection>("inicio");
  // Intro em vídeo (controle roxo -> VYRON BIG PICTURE), depois revela.
  // Desligada nas Configurações/menu: entra direto, sem nem baixar o
  // vídeo (ele é importado sob demanda, pré-carregado no hover do menu).
  const [intro, setIntro] = useState<"playing" | "leaving" | "done">(() =>
    getSettings().bigPictureIntro ? "playing" : "done",
  );
  const [introAssets, setIntroAssets] = useState<BigPictureIntroAssets | null>(() =>
    peekBigPictureIntro(),
  );
  const [installed, setInstalled] = useState<InstalledGame[]>([]);
  const [catalogFavorites, setCatalogFavorites] = useState<string[]>([]);
  // Foco da tela de trás e do overlay são separados: abrir detalhe/
  // menu/busca e voltar não pode jogar o foco pro primeiro jogo da
  // grade (nem trocar o fundo do Início enquanto o menu está aberto).
  const [mainFocusIndex, setMainFocusIndex] = useState(0);
  const [overlayFocusIndex, setOverlayFocusIndex] = useState(0);
  // Mouse parado não rouba o foco do controle/teclado: ao andar pelo
  // controle, a grade rola por baixo do cursor e o navegador dispara
  // mouseenter no card que passou embaixo dele — era o foco "puxando
  // pra esquerda" ao descer depois de andar pra direita. Guardamos
  // onde o cursor estava e ignoramos hover nesse ponto até o mouse
  // se mexer de verdade.
  const pointerRef = useRef<{ x: number; y: number } | null>(null);
  const parkedPointerRef = useRef<{ x: number; y: number } | null>(null);
  const hoverSuppressedUntilRef = useRef(0);
  const [clock, setClock] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<BpGame[] | null>(null);
  // Console da busca que gerou os resultados (null = busca geral) e o
  // termo que gerou: digitar mais letras durante a busca não pode
  // trocar o título dos resultados que estão na tela.
  const [resultsConsole, setResultsConsole] = useState<string | null>(null);
  const [searchedQuery, setSearchedQuery] = useState("");
  const [selectedConsole, setSelectedConsole] = useState<string | null>(null);
  const [catalog, setCatalog] = useState<Game[] | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [detail, setDetail] = useState<BpGame | null>(null);
  // Abrindo um jogo: a tela toda vira a animação, e só "voltar" cancela.
  const [launching, setLaunching] = useState<InstalledGame | null>(null);
  const launchingRef = useRef(false);
  const launchTimer = useRef<number | undefined>(undefined);
  // Vitrine: sem ninguém mexer, os menus somem e fica só a arte.
  const [idleSlide, setIdleSlide] = useState<number | null>(null);
  const idleRef = useRef(false);
  const lastInputAt = useRef(0);

  const overlayOpen = menuOpen || searchOpen || detail !== null;
  const overlayKind = detail ? "detail" : searchOpen ? "search" : menuOpen ? "menu" : null;
  // Tela de trás do overlay: é ela que decide resetar o foco principal.
  const baseKey = results ? "results" : selectedConsole ? `console-${selectedConsole}` : section;
  const viewKey = overlayKind ?? baseKey;
  const focusIndex = overlayOpen ? overlayFocusIndex : mainFocusIndex;
  const setFocusIndex = useCallback(
    (index: number) => {
      if (overlayOpen) setOverlayFocusIndex(index);
      else setMainFocusIndex(index);
    },
    [overlayOpen],
  );
  // Gerações de carga: resposta velha (console/busca anterior) que
  // chega depois não pode sobrescrever a tela atual.
  const catalogTokenRef = useRef(0);
  const searchTokenRef = useRef(0);

  useEffect(() => {
    setInstalled(loadInstalledGames());
    setCatalogFavorites(loadCatalogFavorites());
    const update = () =>
      setClock(new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }));
    update();
    const timer = window.setInterval(update, 15_000);
    // Tela cheia de verdade quando o navegador permite (clique no menu
    // lateral conta como gesto); sem permissão, fica em tela cheia da página.
    document.documentElement.requestFullscreen?.().catch(() => {});
    // Foco na tela desde a entrada: sem foco, o navegador não entrega o
    // controle (nem o teclado) pra página.
    rootRef.current?.focus({ preventScroll: true });
    return () => {
      window.clearInterval(timer);
      // Sair pelo voltar do navegador também sai da tela cheia;
      // sem isso a página anterior ficava fullscreen sem o Big Picture.
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    };
  }, []);

  // Download que termina com o Big Picture aberto entra nos
  // instalados na hora (Biblioteca/Início/detalhe), sem precisar sair e voltar.
  useEffect(() => {
    if (download.completed) setInstalled(loadInstalledGames());
  }, [download.completed]);

  const introRef = useRef(intro);
  introRef.current = intro;
  const introDoneTimer = useRef<number | undefined>(undefined);
  const introVolumeTimer = useRef<number | undefined>(undefined);
  const introDoneAt = useRef(0);
  const introVideoRef = useRef<HTMLVideoElement | null>(null);
  const introMountedAt = useRef(0);
  const introPlayBlocked = useRef(false);
  const introErrorRetries = useRef(0);
  const introSafetyTimer = useRef<number | undefined>(undefined);
  // Som da intro: o clique em "Big Picture" no menu lateral já
  // destravou o áudio (unlockBigPictureAudio, gesto real); aqui tenta
  // tocar com som e, se o navegador bloquear mesmo assim, toca mudo e
  // o primeiro clique/tecla/controle desmuta em vez de pular.
  const [introMuted, setIntroMuted] = useState(false);
  const introMutedRef = useRef(false);
  const introSoundTried = useRef(false);
  const introPlayPending = useRef(false);

  // Desmontar no meio da intro (voltar do navegador) não deixa timer
  // nem vídeo tocando atrás da próxima tela.
  useEffect(
    () => () => {
      window.clearTimeout(introSafetyTimer.current);
      window.clearTimeout(introDoneTimer.current);
      window.clearInterval(introVolumeTimer.current);
      introVideoRef.current?.pause();
    },
    [],
  );

  const setIntroSound = useCallback((on: boolean) => {
    const video = introVideoRef.current;
    if (video) {
      video.muted = !on;
      video.defaultMuted = !on;
      if (on) video.volume = 1;
    }
    introMutedRef.current = !on;
    setIntroMuted(!on);
  }, []);

  // Ref ESTÁVEL do vídeo: ref inline é chamado de novo a cada render e
  // o antigo forçava muted=true toda vez — inclusive no render do
  // clique que desmutava. Era isso que matava o som.
  const introVideoCallbackRef = useCallback((video: HTMLVideoElement | null) => {
    introVideoRef.current = video;
    if (video) {
      video.playsInline = true;
      video.muted = introMutedRef.current;
      video.defaultMuted = introMutedRef.current;
    }
  }, []);

  // Termina a intro revelando a tela com fade (fim do vídeo ou pulo).
  // Pulo por clique/tecla/controle nos primeiros 700ms é ignorado: é o
  // gesto que abriu o Big Picture vazando pra intro, não vontade de pular.
  const finishIntro = useCallback((force = false) => {
    if (introRef.current !== "playing") return;
    if (!force && performance.now() - introMountedAt.current < 700) return;
    window.clearTimeout(introSafetyTimer.current);
    // Marca "leaving" ANTES de mexer no vídeo: clique/tecla/controle que
    // chegarem durante o fade são ignorados (não vazam pra tela de trás
    // abrindo jogo/menu) e onError/onCanPlay não reiniciam o vídeo.
    introRef.current = "leaving";
    setIntro("leaving");
    const video = introVideoRef.current;
    if (video) {
      if (!video.muted && !video.paused && !video.ended) {
        // Som desce rápido e o vídeo PAUSA ainda no começo do fade: o
        // quadro congela e some suave, sem continuar tocando atrás do
        // fade nem desmontar o decoder no meio da reprodução (era o
        // tranco/piscada ao sair/pular).
        const startedAt = performance.now();
        const startVolume = video.volume;
        introVolumeTimer.current = window.setInterval(() => {
          const progress = Math.min(1, (performance.now() - startedAt) / 180);
          video.volume = Math.max(0, startVolume * (1 - progress));
          if (progress >= 1) {
            window.clearInterval(introVolumeTimer.current);
            video.pause();
          }
        }, 20);
      } else {
        video.pause();
      }
    }
    introDoneTimer.current = window.setTimeout(() => {
      introVideoRef.current?.pause();
      introDoneAt.current = performance.now();
      introRef.current = "done";
      setIntro("done");
      // Foco de volta na tela pra teclado/controle responderem na hora.
      rootRef.current?.focus({ preventScroll: true });
    }, 500);
  }, []);

  // Toca a intro de verdade, com som se der: o React não garante a
  // propriedade `muted` antes do navegador avaliar o autoplay, então
  // tudo é forçado na propriedade e o play() é explícito. Sem permissão
  // pra som, cai pra mudo (autoplay mudo é sempre permitido).
  const playIntro = useCallback(() => {
    const video = introVideoRef.current;
    if (!video || introRef.current !== "playing" || introPlayPending.current) return;
    video.playsInline = true;
    // Reforça o contexto destravado no clique do menu (sem gesto aqui
    // resume() só funciona se ele já foi liberado antes — é o caso).
    if (bigPictureAudioUnlocked()) {
      void getBigPictureAudioContext()
        ?.resume()
        .catch(() => {});
    }
    introPlayPending.current = true;
    const attempt = (withSound: boolean): Promise<void> => {
      setIntroSound(withSound);
      return video.play().then(
        () => {
          introPlayPending.current = false;
          introPlayBlocked.current = false;
        },
        () => {
          if (withSound) {
            // Autoplay com som bloqueado: toca mudo, desmuta no 1º gesto.
            return attempt(false);
          }
          introPlayPending.current = false;
          // Nem mudo tocou (iframe da prévia): o poster fica na tela e o
          // primeiro clique/tecla/controle toca o vídeo, já com som.
          introPlayBlocked.current = true;
          return Promise.resolve();
        },
      );
    };
    if (!introSoundTried.current) {
      introSoundTried.current = true;
      void attempt(true);
    } else {
      void attempt(!introMutedRef.current);
    }
  }, [setIntroSound]);

  // Clique/tecla/controle durante a intro: se o autoplay foi bloqueado,
  // toca com som; se está tocando mudo, desmuta; senão, pula.
  const skipIntro = useCallback(() => {
    if (introRef.current !== "playing") return;
    const video = introVideoRef.current;
    if (introPlayBlocked.current && video && video.paused && video.currentTime < 0.1) {
      // Gesto de verdade agora: destrava e toca já com som.
      unlockBigPictureAudio();
      introSoundTried.current = true;
      setIntroSound(true);
      introPlayPending.current = false;
      playIntro();
      return;
    }
    if (video && introMutedRef.current && !video.paused) {
      unlockBigPictureAudio();
      setIntroSound(true);
      void video.play().catch(() => {});
      return;
    }
    finishIntro();
  }, [finishIntro, playIntro, setIntroSound]);

  useEffect(() => {
    if (introRef.current !== "playing") return;
    introMountedAt.current = performance.now();
    introSafetyTimer.current = window.setTimeout(() => finishIntro(true), 10_000);
    // Vídeo sob demanda: normalmente já veio do pré-carregamento no
    // hover do menu lateral; se não, carrega agora e toca ao chegar.
    if (!introAssets) {
      let cancelled = false;
      loadBigPictureIntro()
        .then((loaded) => {
          if (!cancelled) setIntroAssets(loaded);
        })
        .catch(() => finishIntro(true));
      return () => {
        cancelled = true;
        window.clearTimeout(introSafetyTimer.current);
      };
    }
    playIntro();
    // Segurança: se o vídeo travar sem tocar nem dar erro, revela a tela.
    // (Sem pulo por prefers-reduced-motion: a intro é o pedido do usuário
    // e o Windows com animações desligadas ligava isso sem ele saber.)
    return () => {
      window.clearTimeout(introSafetyTimer.current);
      window.clearTimeout(introDoneTimer.current);
      window.clearInterval(introVolumeTimer.current);
    };
  }, [finishIntro, playIntro, introAssets]);

  const exit = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    void navigate({ to: "/" });
  }, [navigate]);

  const focusables = useCallback((): HTMLElement[] => {
    const root = rootRef.current;
    if (!root) return [];
    const scope = overlayOpen
      ? root.querySelector('[data-bp-overlay="true"]')
      : root.querySelector('[data-bp-main="true"]');
    return Array.from((scope ?? root).querySelectorAll<HTMLElement>("[data-bp]:not([disabled])"));
  }, [overlayOpen]);

  // Item focado sumiu/desabilitou (ex.: "Ver resultados" ao apagar
  // letras, "Mostrar mais" ao expandir tudo): foco cai no último
  // item que existe, em vez de ficar fora da lista com o A morto.
  // Roda antes dos resets abaixo pra eles ganharem na troca de tela.
  useEffect(() => {
    const items = focusables();
    if (items.length > 0 && focusIndex > items.length - 1) {
      setFocusIndex(items.length - 1);
    }
  });

  // Tela de trás nova começa no primeiro item; overlay novo também.
  // Fechar overlay NÃO reseta: volta pro jogo onde estava.
  useEffect(() => {
    setMainFocusIndex(0);
  }, [baseKey]);
  useEffect(() => {
    if (overlayKind) setOverlayFocusIndex(0);
  }, [overlayKind]);

  const lastViewRef = useRef({ base: baseKey, overlay: overlayKind });
  // Tela nova ainda sem itens (catálogo carregando): o reset de
  // foco/scroll fica pendente até os itens chegarem, senão a grade
  // nova nascia rolada da posição da tela anterior e voltava suave.
  const pendingBaseResetRef = useRef(false);
  useEffect(() => {
    const baseChanged = lastViewRef.current.base !== baseKey;
    const overlayChanged = lastViewRef.current.overlay !== overlayKind;
    lastViewRef.current = { base: baseKey, overlay: overlayKind };
    if (baseChanged) pendingBaseResetRef.current = true;
    const items = focusables();
    // Tela/overlay novo: foco já cai no primeiro item (o reset do
    // índice vem no próximo render; sem isso rolava pro índice velho
    // antes). Fechando overlay, o índice é o restaurado da tela.
    const index =
      pendingBaseResetRef.current || (overlayChanged && overlayKind)
        ? 0
        : Math.min(focusIndex, items.length - 1);
    const el = items[index];
    if (!el) {
      // Tela sem item focável (resultados vazios, download concluído,
      // catálogo carregando): foco fica na raiz, não num botão que
      // sumiu nem no cabeçalho clicado com o mouse.
      rootRef.current?.focus({ preventScroll: true });
      return;
    }
    const baseReset = pendingBaseResetRef.current;
    if (!overlayKind) pendingBaseResetRef.current = false;
    el.focus({ preventScroll: true });
    // No Início a fileira desliza por transform; rolar a página quebraria isso.
    if (viewKey === "inicio") return;
    // Rolagem só vertical e suave, no contêiner que rola: o
    // scrollIntoView com inline "nearest" também mexia na horizontal
    // e puxava a grade de lado ao descer de fileira.
    let scroller: HTMLElement | null = el.parentElement;
    while (scroller && scroller !== rootRef.current) {
      const overflowY = window.getComputedStyle(scroller).overflowY;
      if (
        (overflowY === "auto" || overflowY === "scroll") &&
        scroller.scrollHeight > scroller.clientHeight + 1
      ) {
        break;
      }
      scroller = scroller.parentElement;
    }
    if (!scroller || scroller === rootRef.current) return;
    const itemRect = el.getBoundingClientRect();
    const scrollerRect = scroller.getBoundingClientRect();
    const target = bpRevealScrollTop({
      scrollTop: scroller.scrollTop,
      viewportHeight: scroller.clientHeight,
      itemTop: itemRect.top - scrollerRect.top,
      itemHeight: itemRect.height,
      margin: 28,
    });
    if (Math.abs(target - scroller.scrollTop) > 1) {
      // Tela nova entra já no lugar; navegar dentro dela rola suave.
      scroller.scrollTo({ top: target, behavior: baseReset ? "auto" : "smooth" });
    }
    // installed entra nas deps: os jogos carregam depois da montagem e
    // o foco precisa cair no primeiro assim que eles aparecem.
    // download idem: ao concluir, o botão de pausar some da tela.
  }, [
    focusIndex,
    viewKey,
    baseKey,
    overlayKind,
    focusables,
    catalog,
    results,
    visibleCount,
    installed,
    download.active,
    download.completed,
  ]);

  const sound = useCallback(
    (name: Parameters<typeof playBpSound>[0]) => {
      if (settings.interfaceSounds) playBpSound(name);
    },
    [settings.interfaceSounds],
  );

  // Início tem duas fileiras que deslizam por transform, com uma delas
  // fora da tela: a navegação é por fileira, não por posição. Cada
  // fileira lembra onde o foco estava.
  const homeRowsRef = useRef({ shelf: 0, consoles: 0, lastShelf: 0, lastConsole: 0 });
  const moveHome = useCallback(
    (direction: BpDirection) => {
      const rows = homeRowsRef.current;
      const current = mainFocusIndex;
      const onConsoles = current >= rows.shelf;
      let next = current;
      if (direction === "left") {
        next = Math.max(onConsoles ? rows.shelf : 0, current - 1);
      } else if (direction === "right") {
        next = Math.min((onConsoles ? rows.shelf + rows.consoles : rows.shelf) - 1, current + 1);
      } else if (direction === "down" && !onConsoles && rows.consoles > 0) {
        rows.lastShelf = current;
        next = rows.shelf + Math.min(rows.lastConsole, rows.consoles - 1);
      } else if (direction === "up" && onConsoles) {
        rows.lastConsole = current - rows.shelf;
        next = Math.min(rows.lastShelf, rows.shelf - 1);
      }
      if (next === current) return;
      sound("move");
      setMainFocusIndex(next);
    },
    [mainFocusIndex, sound],
  );

  const move = useCallback(
    (direction: BpDirection) => {
      if (viewKey === "inicio") return moveHome(direction);
      const items = focusables();
      if (items.length === 0) return;
      const current = Math.min(focusIndex, items.length - 1);
      const rects = items.map((el) => {
        const r = el.getBoundingClientRect();
        return { x: r.x, y: r.y, width: r.width, height: r.height };
      });
      const next = spatialNext(rects, current, direction);
      if (next !== current) sound("move");
      setFocusIndex(next);
    },
    [viewKey, moveHome, focusables, focusIndex, setFocusIndex, sound],
  );

  // Sem efeito colateral dentro do updater do setState (o React pode
  // chamá-lo duas vezes: toast/save duplicados).
  const toggleInstalledFavorite = useCallback(
    (id: string) => {
      const next = installed.map((g) => (g.id === id ? { ...g, favorite: !g.favorite } : g));
      setInstalled(next);
      saveInstalledGames(next);
      const game = next.find((g) => g.id === id);
      toast(game?.favorite ? "Adicionado aos favoritos" : "Removido dos favoritos");
    },
    [installed],
  );

  const toggleCatalogFavorite = useCallback(
    (key: string) => {
      const next = catalogFavorites.includes(key)
        ? catalogFavorites.filter((f) => f !== key)
        : [...catalogFavorites, key];
      setCatalogFavorites(next);
      try {
        window.localStorage.setItem(CATALOG_FAVORITES_KEY, JSON.stringify(next));
      } catch {
        // sem storage: mantém só na sessão
      }
      toast(next.includes(key) ? "Adicionado aos favoritos" : "Removido dos favoritos");
    },
    [catalogFavorites],
  );

  // Instalado correspondente a um jogo de catálogo/resultados. O
  // installedId capturado na busca envelhece (download concluiu
  // depois), então título+console também casa.
  const installedMatch = useCallback(
    (game: BpGame): InstalledGame | undefined =>
      installed.find((g) => g.id === game.installedId) ??
      installed.find((g) => g.title === game.title && g.console === game.console),
    [installed],
  );

  const favoriteGame = useCallback(
    (game: BpGame) => {
      const match = installedMatch(game);
      if (match) toggleInstalledFavorite(match.id);
      else toggleCatalogFavorite(`${game.console}|${game.title}`);
    },
    [installedMatch, toggleInstalledFavorite, toggleCatalogFavorite],
  );

  const favoriteFocused = useCallback(() => {
    // No detalhe, X favorita o jogo aberto mesmo com o foco no Jogar.
    if (detail) {
      favoriteGame(detail);
      return;
    }
    const items = focusables();
    const el = items[Math.min(focusIndex, items.length - 1)];
    const favId = el?.dataset["favId"];
    const favKey = el?.dataset["favKey"];
    if (favId) toggleInstalledFavorite(favId);
    else if (favKey) toggleCatalogFavorite(favKey);
  }, [
    detail,
    favoriteGame,
    focusables,
    focusIndex,
    toggleInstalledFavorite,
    toggleCatalogFavorite,
  ]);

  const openConsole = useCallback((name: string) => {
    const token = ++catalogTokenRef.current;
    setSelectedConsole(name);
    setCatalog(null);
    setVisibleCount(PAGE_SIZE);
    setCatalogLoading(true);
    const def = consoleLibraries[name];
    if (!def) {
      setCatalogLoading(false);
      setCatalog([]);
      return;
    }
    // Abrir A, voltar e abrir B: a resposta de A chegando depois não
    // pode virar o catálogo de B (nem desligar o "carregando" dele).
    def
      .load()
      .then((games) => {
        if (catalogTokenRef.current === token) setCatalog(games);
      })
      .catch(() => {
        if (catalogTokenRef.current === token) setCatalog([]);
      })
      .finally(() => {
        if (catalogTokenRef.current === token) setCatalogLoading(false);
      });
  }, []);

  const runSearch = useCallback(async () => {
    // Mesmo critério do filtro: "a-" tem 2 caracteres mas 1 letra.
    if (normalizeSearch(query).length < 2 || searching) return;
    const token = ++searchTokenRef.current;
    const searched = query;
    setSearching(true);
    try {
      // Dentro da área de um console, a busca é só dele; fora, é geral.
      const scopeTitle = selectedConsole
        ? (consoleLibraries[selectedConsole]?.title ?? selectedConsole)
        : null;
      const entries = Object.entries(consoleLibraries).filter(
        ([name]) => !selectedConsole || name === selectedConsole,
      );
      const loaded = await Promise.allSettled(
        entries.map(async ([name, def]) => {
          const games = await def.load();
          return games.map((g): BpGame => ({
            title: g.title,
            cover: g.cover,
            console: def.title,
            badge: g.badge,
            cropTop: g.cropTop,
            wideArt: g.wideArt,
            installedId: installed.find((i) => i.title === g.title && i.console === def.title)?.id,
          }));
        }),
      );
      const all = loaded.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
      // Fechou a busca (voltar/menu/clique fora) enquanto carregava:
      // os resultados não podem pipocar na tela depois.
      if (searchTokenRef.current !== token) return;
      setResults(filterSearchGames(all, searched, 120, scopeTitle));
      setResultsConsole(scopeTitle);
      setSearchedQuery(searched.trim());
      setSearchOpen(false);
      setVisibleCount(PAGE_SIZE);
    } finally {
      setSearching(false);
    }
  }, [query, searching, installed, selectedConsole]);

  // Fechar a busca sem concluir invalida a busca em andamento.
  const closeSearch = useCallback(() => {
    searchTokenRef.current += 1;
    setSearchOpen(false);
  }, []);

  const back = useCallback(() => {
    if (detail) return setDetail(null);
    if (searchOpen) return closeSearch();
    if (menuOpen) return setMenuOpen(false);
    if (results) {
      setResults(null);
      setResultsConsole(null);
      setVisibleCount(PAGE_SIZE);
      return;
    }
    if (selectedConsole) {
      catalogTokenRef.current += 1;
      setSelectedConsole(null);
      setCatalog(null);
      setCatalogLoading(false);
      return;
    }
    if (section !== "inicio") return setSection("inicio");
    setMenuOpen(true);
  }, [detail, searchOpen, menuOpen, results, selectedConsole, section, closeSearch]);

  const changeSection = useCallback(
    (next: BpSection) => {
      catalogTokenRef.current += 1;
      closeSearch();
      setSection(next);
      setSelectedConsole(null);
      setCatalog(null);
      setCatalogLoading(false);
      setResults(null);
      setResultsConsole(null);
      setDetail(null);
      setMenuOpen(false);
    },
    [closeSearch],
  );

  const selectFocused = useCallback(() => {
    const items = focusables();
    items[Math.min(focusIndex, items.length - 1)]?.click();
  }, [focusables, focusIndex]);

  // Digitar na busca: teto de tamanho (a caixa estourava e empurrava
  // o cursor pra fora) e sem espaço no começo/duplicado.
  const appendQuery = useCallback((text: string) => {
    setQuery((q) => {
      if (text === " " && (q.length === 0 || q.endsWith(" "))) return q;
      return (q + text).slice(0, 64);
    });
  }, []);

  const wake = useCallback(() => {
    idleRef.current = false;
    lastInputAt.current = performance.now();
    setIdleSlide(null);
  }, []);

  const cancelLaunch = useCallback(() => {
    window.clearTimeout(launchTimer.current);
    launchingRef.current = false;
    setLaunching(null);
  }, []);

  // Abertura do jogo: disco girando, som e o controle vibrando junto.
  // No app de Windows, é no fim dela que o jogo abre de verdade.
  const startLaunch = useCallback(
    (game: InstalledGame) => {
      if (launchingRef.current) return;
      launchingRef.current = true;
      setLaunching(game);
      sound("launch");
      pads.forEach((pad) => void rumble(pad.index, 420));
      launchTimer.current = window.setTimeout(() => {
        cancelLaunch();
        lastInputAt.current = performance.now();
        toast("O jogo abre pelo app Windows; nesta versão web ainda não inicia.");
      }, BP_LAUNCH_MS);
    },
    [sound, pads, cancelLaunch],
  );

  useEffect(() => () => window.clearTimeout(launchTimer.current), []);

  // Entra na vitrine depois de um tempo parado, só no Início.
  const canIdle =
    intro === "done" && viewKey === "inicio" && installed.length > 0 && launching === null;
  useEffect(() => {
    if (!canIdle) {
      idleRef.current = false;
      setIdleSlide(null);
      return;
    }
    lastInputAt.current = performance.now();
    const timer = window.setInterval(() => {
      if (idleRef.current || performance.now() - lastInputAt.current < IDLE_AFTER_MS) return;
      idleRef.current = true;
      setIdleSlide(0);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [canIdle]);
  const idle = idleSlide !== null;
  useEffect(() => {
    if (!idle) return;
    const timer = window.setInterval(
      () => setIdleSlide((slide) => (slide === null ? null : slide + 1)),
      IDLE_SLIDE_MS,
    );
    return () => window.clearInterval(timer);
  }, [idle]);

  const handleAction = useCallback(
    (action: BpPadAction) => {
      if (introRef.current !== "done") {
        skipIntro();
        return;
      }
      // O botão que pulou a intro não pode agir na tela de trás logo
      // em seguida (abrir o jogo focado): respiro curto pós-intro.
      if (performance.now() - introDoneAt.current < 300) return;
      lastInputAt.current = performance.now();
      // Na vitrine, o primeiro botão só acorda a tela.
      if (idleRef.current) {
        wake();
        return;
      }
      // Jogo abrindo: só dá pra cancelar.
      if (launchingRef.current) {
        if (action === "back") cancelLaunch();
        return;
      }
      // Controle/teclado no comando: hover do mouse parado fica
      // suspenso até o mouse se mexer (a rolagem suave leva ~meio
      // segundo; 700ms cobre o mouseenter da grade passando embaixo).
      parkedPointerRef.current = pointerRef.current ? { ...pointerRef.current } : null;
      hoverSuppressedUntilRef.current = performance.now() + 700;
      if (action === "up" || action === "down" || action === "left" || action === "right") {
        move(action);
      } else if (action === "select") {
        sound("select");
        selectFocused();
      } else if (action === "back") {
        sound("back");
        back();
      } else if (action === "favorite") {
        if (searchOpen) setQuery((q) => q.slice(0, -1));
        else {
          sound("favorite");
          favoriteFocused();
        }
      } else if (action === "search") {
        if (searchOpen) appendQuery(" ");
        else {
          sound("select");
          setMenuOpen(false);
          setDetail(null);
          setSearchOpen(true);
        }
      } else if (action === "prevSection" || action === "nextSection") {
        if (!overlayOpen) {
          sound("section");
          changeSection(cycleSection(section, action === "nextSection" ? 1 : -1));
        }
      } else if (action === "menu") {
        sound(menuOpen ? "back" : "select");
        if (searchOpen) closeSearch();
        setDetail(null);
        setMenuOpen((open) => !open);
      }
    },
    [
      move,
      selectFocused,
      back,
      favoriteFocused,
      searchOpen,
      menuOpen,
      overlayOpen,
      changeSection,
      section,
      skipIntro,
      appendQuery,
      closeSearch,
      sound,
      wake,
      cancelLaunch,
    ],
  );

  const actionRef = useRef(handleAction);
  actionRef.current = handleAction;

  // Teclado
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      unlockBigPictureAudio();
      // Modificador sozinho (Shift/Ctrl/Alt/CapsLock) não é comando:
      // não pula a intro nem faz nada na tela.
      if (["Shift", "Control", "Alt", "Meta", "CapsLock"].includes(event.key)) return;
      if (introRef.current !== "done") {
        event.preventDefault();
        skipIntro();
        return;
      }
      if (performance.now() - introDoneAt.current < 300) {
        event.preventDefault();
        return;
      }
      // Tab escapava do overlay pra grade atrás (foco do DOM divergia
      // do foco visual); aqui quem navega é seta/controle.
      if (event.key === "Tab") {
        event.preventDefault();
        return;
      }
      // Atalho do navegador/sistema (Ctrl+X, Alt+seta…) não vira
      // ação do Big Picture.
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const key = event.key;
      if (searchOpen && key.length === 1) {
        // Na busca, letra digitada escreve (o teclado na tela é pro controle).
        if (key === " ") event.preventDefault();
        appendQuery(key.toUpperCase());
        return;
      }
      const map: Record<string, BpPadAction> = {
        ArrowUp: "up",
        ArrowDown: "down",
        ArrowLeft: "left",
        ArrowRight: "right",
        Enter: "select",
        Escape: "back",
        Backspace: searchOpen ? "favorite" : "back",
        x: "favorite",
        X: "favorite",
        y: "search",
        Y: "search",
        m: "menu",
        M: "menu",
        q: "prevSection",
        Q: "prevSection",
        e: "nextSection",
        E: "nextSection",
      };
      const action = map[key];
      if (!action) return;
      event.preventDefault();
      // Segurar a tecla só repete direção (e apagar na busca):
      // Enter segurado re-clicava atrás do overlay, Esc segurado
      // voltava camadas e abria/fechava o menu, X alternava favorito.
      const repeatable =
        action === "up" ||
        action === "down" ||
        action === "left" ||
        action === "right" ||
        (searchOpen && action === "favorite");
      if (event.repeat && !repeatable) return;
      actionRef.current(action);
    };
    // Espaço/Enter soltos depois do pulo ativariam o botão focado atrás
    // da intro (click dispara no keyup): engole o keyup durante a intro
    // e no respiro logo depois dela.
    const onKeyUp = (event: KeyboardEvent) => {
      if (introRef.current !== "done" || performance.now() - introDoneAt.current < 300) {
        event.preventDefault();
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [searchOpen, skipIntro, appendQuery]);

  // Controle (Gamepad API): borda de subida + repetição no analógico/direcional.
  // Lê TODOS os controles conectados (o primeiro pode ser um virtual parado,
  // ex. DS4Windows, e o de verdade ser o segundo), aceita mapeamento fora do
  // standard (Firefox/Safari/genérico) e não depende só do rAF, que pausa
  // quando a janela perde o foco — o intervalo mantém a leitura viva.
  useEffect(() => {
    let frame = 0;
    let lastPollAt = 0;
    const pressedByPad = new Map<number, Set<BpPadAction>>();
    let lastDirection: BpDirection | null = null;
    let lastMoveAt = 0;
    const poll = () => {
      const now = performance.now();
      if (now - lastPollAt < 8) return;
      lastPollAt = now;
      let direction: BpDirection | null = null;
      const seen = new Set<number>();
      for (const pad of navigator.getGamepads?.() ?? []) {
        if (!pad?.connected) continue;
        seen.add(pad.index);
        const state = bpPadState(pad);
        const pressed = pressedByPad.get(pad.index) ?? new Set<BpPadAction>();
        state.actions.forEach((action) => {
          if (!pressed.has(action)) actionRef.current(action);
        });
        pressedByPad.set(pad.index, state.actions);
        direction ??= state.direction;
      }
      for (const index of pressedByPad.keys()) {
        if (!seen.has(index)) pressedByPad.delete(index);
      }
      // Direção: anda na hora ao apertar/mudar e repete segurando.
      if (direction && direction !== lastDirection) {
        actionRef.current(direction);
        lastMoveAt = now;
      } else if (direction && now - lastMoveAt > 220) {
        actionRef.current(direction);
        lastMoveAt = now;
      }
      lastDirection = direction;
    };
    const loop = () => {
      poll();
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    const timer = window.setInterval(poll, 16);
    // O navegador só expõe o controle depois de um botão apertado com a
    // página em foco; ao conectar, traz o foco pra cá e já lê na hora —
    // o botão que conectou também conta como ação.
    const onConnect = (event: GamepadEvent) => {
      pressedByPad.delete(event.gamepad.index);
      rootRef.current?.focus({ preventScroll: true });
      lastPollAt = 0;
      poll();
    };
    const onFocus = () => {
      lastPollAt = 0;
      poll();
    };
    window.addEventListener("gamepadconnected", onConnect);
    window.addEventListener("focus", onFocus);
    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(timer);
      window.removeEventListener("gamepadconnected", onConnect);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  // Hover só move o foco se o mouse se mexeu de verdade. Mouse parado
  // com a grade rolando por baixo dispara mouseenter sozinho; esse é
  // ignorado (senão descer na grade puxava o foco pra coluna do cursor).
  const hoverTo = (index: number) => (event: ReactMouseEvent) => {
    if (
      performance.now() < hoverSuppressedUntilRef.current &&
      (parkedPointerRef.current === null ||
        isParkedPointer(parkedPointerRef.current, { x: event.clientX, y: event.clientY }))
    ) {
      return;
    }
    setFocusIndex(index);
  };
  const trackPointer = (event: ReactPointerEvent) => {
    const previous = pointerRef.current;
    pointerRef.current = { x: event.clientX, y: event.clientY };
    if (!isParkedPointer(previous, pointerRef.current)) {
      lastInputAt.current = performance.now();
      if (idleRef.current) wake();
    }
    // Movimento real do mouse devolve o hover na hora (rolagem por
    // baixo do cursor parado não gera pointermove).
    if (
      performance.now() < hoverSuppressedUntilRef.current &&
      (!previous ||
        !isParkedPointer(previous, pointerRef.current) ||
        (parkedPointerRef.current !== null &&
          !isParkedPointer(parkedPointerRef.current, pointerRef.current)))
    ) {
      parkedPointerRef.current = null;
      hoverSuppressedUntilRef.current = 0;
    }
  };
  const detailInstalled = detail ? installedMatch(detail) : undefined;
  const detailLogo = detail ? consoleLogoFor(detail.console) : undefined;
  const downloadPct = Math.min(
    100,
    Math.max(0, Math.floor((download.downloadedMb / Math.max(1, download.totalMb)) * 100)),
  );
  const padConnected = pads.length > 0;
  const input: BpInput = pads[0]?.kind ?? "keyboard";

  // Estante do Início: jogos, o que está baixando e a coleção toda.
  const downloading = download.active && !download.completed;
  const homeItems: BpHomeItem[] = [
    ...installed.map((game): BpHomeItem => {
      const played = relativePlayed(game.lastPlayedAt);
      const minutes = game.playMinutes ?? BP_HOME_PLAYED_MINUTES[game.id];
      return {
        kind: "game",
        key: game.id,
        game,
        meta: [
          played ? `Jogado ${played}` : "Pronto pra jogar",
          minutes ? `${minutes} min no total` : "",
        ]
          .filter(Boolean)
          .join(" · "),
      };
    }),
    ...(downloading
      ? [
          {
            kind: "download" as const,
            key: "download",
            title: download.gameName,
            console: download.gameConsole,
            cover: download.cover,
            pct: downloadPct,
            paused: download.paused,
          },
        ]
      : []),
    { kind: "library", key: "library", count: installed.length },
  ];
  const homeConsoles = useMemo(() => homeConsoleNames(identity.console), [identity.console]);
  homeRowsRef.current.shelf = homeItems.length;
  homeRowsRef.current.consoles = homeConsoles.length;

  const installedAsBp = (game: InstalledGame): BpGame => ({
    title: game.title,
    cover: game.cover,
    console: game.console,
    installedId: game.id,
    wideArt: game.wideArt,
  });

  const catalogTitle = selectedConsole
    ? (consoleLibraries[selectedConsole]?.title ?? selectedConsole)
    : null;
  const installedInConsole = catalogTitle
    ? installed.filter((g) => g.console === catalogTitle).length
    : 0;

  const installedBpList = useMemo(() => installed.map(installedAsBp), [installed]);
  const catalogGames = useMemo<BpGame[]>(
    () =>
      catalog && catalogTitle
        ? catalog.map((g) => ({
            title: g.title,
            cover: g.cover,
            console: catalogTitle,
            badge: g.badge,
            cropTop: g.cropTop,
            wideArt: g.wideArt,
            installedId: installed.find((i) => i.title === g.title && i.console === catalogTitle)
              ?.id,
          }))
        : [],
    [catalog, catalogTitle, installed],
  );
  // Lista da tela atual: é dela que saem as capas pra pré-carregar.
  const activeGames: BpGame[] = results
    ? results
    : selectedConsole
      ? catalogGames
      : section === "biblioteca" || section === "inicio"
        ? installedBpList
        : [];

  // Cenário da tela inteira: acompanha o jogo (ou console) em foco.
  const gameScenery = (game: {
    id?: string;
    title: string;
    console: string;
    cover: string;
    wideArt?: string | undefined;
  }) => ({
    key: `game-${game.console}-${game.title}`,
    wide: wideArtFor(game),
    cover: game.cover,
  });
  const homeFocus = homeItems[mainFocusIndex];
  const idleGame = idleSlide === null ? undefined : installed[idleSlide % installed.length];
  const wantedScenery = ((): BpScenery => {
    if (idleGame) return gameScenery(idleGame);
    if (detail) return gameScenery(detailInstalled ?? { ...detail, id: detail.installedId });
    if (results || selectedConsole) {
      const game = activeGames[Math.min(mainFocusIndex, activeGames.length - 1)];
      if (game) return gameScenery({ id: game.installedId, title: game.title, console: game.console, cover: game.cover, wideArt: game.wideArt });
      return {
        key: `console-${selectedConsole ?? "busca"}`,
        tint: consoleTint(selectedConsole ?? undefined),
      };
    }
    if (section === "biblioteca") {
      const game = installed[Math.min(mainFocusIndex, installed.length - 1)];
      return game ? gameScenery(game) : { key: "vazio" };
    }
    if (section === "consoles") {
      const names = consoles.map((c) => c.name).filter((name) => consoleLibraries[name]);
      const name = names[mainFocusIndex];
      return { key: `luz-${name ?? ""}`, tint: consoleTint(name) };
    }
    if (section === "downloads") return { key: "download", wide: wideArtFor({ title: download.gameName, cover: DOWNLOAD_COVER }), cover: DOWNLOAD_COVER };
    if (homeFocus?.kind === "game") return gameScenery(homeFocus.game);
    if (homeFocus?.kind === "download") return { key: "download", wide: wideArtFor({ title: homeFocus.title, cover: homeFocus.cover }), cover: homeFocus.cover };
    if (homeFocus?.kind === "library") return { key: "colecao" };
    const name = homeConsoles[mainFocusIndex - homeItems.length];
    return {
      key: `console-${name ?? ""}`,
      tint: consoleTint(name),
      logo: name ? consoleLogos[name]?.src : undefined,
    };
  })();
  // Passar rápido por dez capas não pede dez fundos: espera o foco parar.
  const [scenery, setScenery] = useState<BpScenery>(wantedScenery);
  const wantedSceneryRef = useRef(wantedScenery);
  wantedSceneryRef.current = wantedScenery;
  useEffect(() => {
    const timer = window.setTimeout(() => setScenery(wantedSceneryRef.current), 40);
    return () => window.clearTimeout(timer);
  }, [wantedScenery.key]);
  const homeFocusIsGame = section === "inicio" && homeFocus?.kind === "game";
  const sceneryDim = !detail && baseKey !== "inicio";

  // Instalados: capa + arte larga de todos (são poucos) já na entrada,
  // pra fileira e fundo do Início nascerem prontos.
  useEffect(() => {
    installed.slice(0, 24).forEach((game, index) => {
      preloadBpImage(game.cover, index < 4);
      preloadBpImage(homeArtFor(game), index < 2);
    });
  }, [installed]);

  // Foco e vizinhos sempre pré-carregados (capas da grade e, no Início,
  // a arte larga dos próximos jogos).
  useEffect(() => {
    if (detail) {
      preloadBpImage(detail.cover, true);
      if (detailInstalled) preloadBpImage(homeArtFor(detailInstalled), true);
      return;
    }
    if (menuOpen || searchOpen) return;
    preloadBpImages(
      preloadWindowUrls(
        activeGames.map((g) => coverSources(g.cover)[0] ?? g.cover),
        mainFocusIndex,
        24,
      ),
      9,
    );
    if (section === "inicio" && !selectedConsole && !results) {
      installed
        .slice(Math.max(0, mainFocusIndex - 1), mainFocusIndex + 4)
        .forEach((game) => preloadBpImage(homeArtFor(game), true));
    }
    // activeGames é derivado das deps abaixo; incluí-lo recriaria o efeito
    // a cada render sem mudar as URLs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    mainFocusIndex,
    section,
    selectedConsole,
    results,
    catalogGames,
    installed,
    detail,
    menuOpen,
    searchOpen,
  ]);

  // Catálogo/resultados novos: aquece o começo da grade em segundo plano.
  useEffect(() => {
    if (catalogGames.length > 0) {
      preloadBpImagesIdle(catalogGames.slice(0, 40).map((g) => coverSources(g.cover)[0] ?? g.cover));
    }
  }, [catalogGames]);
  useEffect(() => {
    if (results && results.length > 0) {
      preloadBpImagesIdle(results.slice(0, 40).map((g) => coverSources(g.cover)[0] ?? g.cover));
    }
  }, [results]);

  // Logos dos consoles e capa do download aquecidos antes de abrir a aba.
  useEffect(() => {
    if (section === "consoles") {
      preloadBpImagesIdle(
        consoles.map((c) => consoleLogos[c.name]?.src).filter((src): src is string => Boolean(src)),
      );
    }
    if (section === "downloads") preloadBpImage(DOWNLOAD_COVER, true);
  }, [section]);

  // Grade sem fim: perto do fim do que está na tela, monta a próxima
  // leva sozinha (capas já pré-carregadas), sem botão no meio do caminho.
  useEffect(() => {
    if (overlayOpen || (!results && !selectedConsole)) return;
    if (mainFocusIndex >= visibleCount - 16 && visibleCount < activeGames.length) {
      setVisibleCount((count) => Math.min(count + PAGE_SIZE, activeGames.length));
    }
  }, [mainFocusIndex, visibleCount, results, selectedConsole, overlayOpen, activeGames.length]);

  const gameGrid = (games: BpGame[], subtitleFor: (g: BpGame) => string | undefined) => (
    <>
      <div className="grid grid-cols-4 gap-5 lg:grid-cols-6 xl:grid-cols-8">
        {games.slice(0, visibleCount).map((game, index) => {
          const favKey = `${game.console}|${game.title}`;
          const match = installedMatch(game);
          const isFavorite = match ? match.favorite : catalogFavorites.includes(favKey);
          return (
            <CoverCard
              key={`${favKey}-${index}`}
              game={game}
              subtitle={subtitleFor(game)}
              favorite={isFavorite}
              favId={match?.id}
              favKey={match ? undefined : favKey}
              focused={!overlayOpen && index === mainFocusIndex}
              eager={Math.abs(index - mainFocusIndex) <= 16}
              onHover={hoverTo(index)}
              onSelect={() => {
                // Clique/toque sem hover: voltar do detalhe cai
                // neste jogo, não no foco velho do controle.
                setMainFocusIndex(index);
                setDetail(game);
              }}
            />
          );
        })}
      </div>
      {games.length > visibleCount && (
        <button
          type="button"
          data-bp
          onMouseEnter={hoverTo(visibleCount)}
          onClick={() => {
            setMainFocusIndex(visibleCount);
            setVisibleCount((count) => count + PAGE_SIZE);
          }}
          className="mt-8 rounded-lg bg-white/10 px-6 py-3 text-sm font-bold text-white outline-none focus:bg-white focus:text-black"
        >
          Mostrar mais ({games.length - visibleCount} restantes)
        </button>
      )}
    </>
  );

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      onPointerMove={trackPointer}
      onPointerDown={(event) => {
        unlockBigPictureAudio();
        trackPointer(event);
        rootRef.current?.focus({ preventScroll: true });
      }}
      onClick={(event) => {
        // Som do clique do mouse/toque: teclado e controle já tocam
        // pelo handleAction, e o clique sintético do selectFocused
        // (isTrusted falso) não pode tocar de novo.
        if (!event.isTrusted || intro !== "done" || launching) return;
        const el = (event.target as HTMLElement).closest("button, [role='button']");
        if (!el || el.closest("[data-bp-own-sound]")) return;
        sound("select");
      }}
      className="fixed inset-0 overflow-hidden bg-black text-white outline-none"
    >
      {/* A tela inteira é o jogo em foco. */}
      <BpScene scenery={scenery} dim={sceneryDim} idle={idle} />
      {idleGame && <BpIdle title={idleGame.title} clock={clock} />}
      {launching && <BpLaunch game={launching} />}

      {intro !== "done" && (
        <div
          role="button"
          tabIndex={-1}
          aria-label="Pular intro"
          aria-hidden={intro === "leaving"}
          onClick={skipIntro}
          className={cn(
            "bp-intro absolute inset-0 z-50 cursor-default overflow-hidden bg-black",
            intro === "leaving" && "bp-intro-leaving",
          )}
        >
          {introAssets && (
            <video
              ref={introVideoCallbackRef}
              src={introAssets.video}
              poster={introAssets.poster}
              playsInline
              preload="auto"
              onCanPlay={playIntro}
              onVolumeChange={(event) => {
                // Estado segue o elemento de verdade: se o navegador
                // forçou mudo, o aviso de ativar o som aparece.
                const muted = event.currentTarget.muted;
                if (introRef.current === "playing" && muted !== introMutedRef.current) {
                  introMutedRef.current = muted;
                  setIntroMuted(muted);
                }
              }}
              onPlaying={() => {
                introPlayBlocked.current = false;
                // Segurança conta a partir de quando tocou de verdade.
                window.clearTimeout(introSafetyTimer.current);
                introSafetyTimer.current = window.setTimeout(() => finishIntro(true), 9_000);
              }}
              onEnded={() => finishIntro(true)}
              onError={() => {
                // Saindo/terminado: erro tardio não recarrega o vídeo
                // (load() voltaria pro poster e piscaria durante o fade).
                if (introRef.current !== "playing") return;
                // Um erro transitório não some com a intro: recarrega e
                // tenta de novo; só desiste no segundo erro.
                const video = introVideoRef.current;
                if (video && introErrorRetries.current < 1) {
                  introErrorRetries.current += 1;
                  video.load();
                  playIntro();
                  return;
                }
                finishIntro(true);
              }}
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
          {introMuted && intro === "playing" && (
            <div className="absolute bottom-10 left-1/2 flex -translate-x-1/2 animate-pulse items-center gap-2.5 rounded-full bg-violet-600/90 px-5 py-2.5 text-sm font-bold text-white shadow-lg ring-1 ring-white/30 backdrop-blur">
              <VolumeX className="size-5" />
              Clique para ativar o som
            </div>
          )}
        </div>
      )}

      <div
        className={cn("bpc-chrome relative flex h-full flex-col", idle && "bpc-chrome-off")}
        aria-hidden={idle || launching ? true : undefined}
      >
        {/* Topo */}
        <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-6 px-14 pt-7">
          <Image src="/images/vyron-logo.svg" alt="Vyron" width={40} height={40} />
          <nav aria-label="Seções" className="flex items-center gap-2">
            <BpKey input={input} glyph="prev" />
            {BP_SECTIONS.map((item) => (
              <button
                key={item}
                type="button"
                tabIndex={-1}
                onClick={() => changeSection(item)}
                aria-current={section === item ? "page" : undefined}
                className={cn(
                  "rounded-full px-5 py-2 text-[17px] font-bold transition duration-300",
                  section === item && !selectedConsole && !results
                    ? "bg-white text-black"
                    : "text-white/70 hover:text-white",
                )}
              >
                {BP_SECTION_LABELS[item]}
              </button>
            ))}
            <BpKey input={input} glyph="next" />
          </nav>
          <div className="flex items-center justify-end gap-5">
            <button
              type="button"
              tabIndex={-1}
              onClick={() => handleAction("search")}
              className="flex items-center gap-2 text-[15px] font-semibold text-white/85 hover:text-white"
            >
              Buscar
              <BpKey input={input} glyph="search" />
            </button>
            <Gamepad2
              className={cn("size-6", padConnected ? "text-emerald-400" : "text-white/35")}
              aria-label={padConnected ? "Controle conectado" : "Sem controle"}
            />
            <span className="text-[22px] font-bold tabular-nums">{clock}</span>
            <button
              type="button"
              tabIndex={-1}
              onClick={() => handleAction("menu")}
              aria-label="Menu"
              className="flex size-9 items-center justify-center rounded-full bg-[#2a3f8f] text-sm font-bold"
            >
              <IdentityAvatar
                identity={identity}
                comfortBadge="xs"
                wrapperClassName="size-full"
                className="size-full"
              />
            </button>
          </div>
        </header>

        {/* Conteúdo. Com o detalhe aberto, some de verdade: o detalhe é
            só capa + título sobre a arte, sem a fileira atrás. */}
        <main
          key={baseKey}
          data-bp-main="true"
          aria-hidden={detail ? true : undefined}
          className={cn(
            "bpc-section min-h-0 flex-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
            // O Início desliza as próprias fileiras; as grades rolam.
            baseKey === "inicio"
              ? "overflow-visible"
              : "overflow-x-hidden overflow-y-auto px-14 pt-8 pb-6",
            detail && "invisible pointer-events-none",
          )}
        >
          {results ? (
            <>
              <h1 className="text-4xl font-extrabold tracking-tight">Resultados</h1>
              <p className="mt-1.5 text-sm text-white/50">
                {results.length} {results.length === 1 ? "jogo encontrado" : "jogos encontrados"}{" "}
                para “{searchedQuery}”{resultsConsole ? ` no ${resultsConsole}` : ""}
              </p>
              <div className="mt-7">
                {results.length > 0 ? (
                  gameGrid(results, (g) => g.console)
                ) : (
                  <p className="text-white/60">Nenhum jogo com esse nome. Tente outra busca.</p>
                )}
              </div>
            </>
          ) : selectedConsole ? (
            <>
              <div className="flex h-16 items-center">
                {consoleLogos[selectedConsole] ? (
                  <FadeImage
                    src={consoleLogos[selectedConsole].src}
                    alt={catalogTitle ?? selectedConsole}
                    priority
                    className="max-h-16 max-w-56 object-contain"
                  />
                ) : (
                  <h1 className="text-4xl font-extrabold tracking-tight">{catalogTitle}</h1>
                )}
              </div>
              <p className="mt-2 text-sm text-white/50">
                {catalogLoading
                  ? "Carregando jogos…"
                  : `${(catalog?.length ?? 0).toLocaleString("pt-BR")} jogos · ${installedInConsole} no seu PC`}
              </p>
              <div className="mt-7">
                {catalogLoading && !catalog ? (
                  // Esqueleto na mesma grade: nada pula quando as capas chegam.
                  <div
                    className="grid grid-cols-4 gap-5 lg:grid-cols-6 xl:grid-cols-8"
                    aria-hidden="true"
                  >
                    {Array.from({ length: 24 }).map((_, index) => (
                      <div key={index}>
                        <div className="bp-skeleton relative aspect-[3/4] overflow-hidden rounded-xl" />
                        <div className="mt-2 h-5">
                          <div className="h-3.5 w-3/4 rounded bg-white/10" />
                        </div>
                        <div className="h-4" />
                      </div>
                    ))}
                  </div>
                ) : (
                  catalog &&
                  gameGrid(catalogGames, (g) => (g.installedId ? "Instalado" : undefined))
                )}
              </div>
            </>
          ) : section === "inicio" ? (
            <BpHome
              items={homeItems}
              consoleNames={homeConsoles}
              focusIndex={mainFocusIndex}
              active={!overlayOpen && !launching}
              onSelectItem={(item, index) => {
                setMainFocusIndex(index);
                if (item.kind === "game") setDetail(installedAsBp(item.game));
                else changeSection(item.kind === "download" ? "downloads" : "biblioteca");
              }}
              onSelectConsole={(name, index) => {
                setMainFocusIndex(index);
                setSection("consoles");
                if (name !== BP_ALL_CONSOLES) openConsole(name);
              }}
            />
          ) : section === "biblioteca" ? (
            <>
              <h1 className="text-4xl font-extrabold tracking-tight">Biblioteca</h1>
              <p className="mt-1.5 text-sm text-white/50">
                {installed.length} {installed.length === 1 ? "jogo instalado" : "jogos instalados"}{" "}
                neste PC
              </p>
              <div className="mt-7 grid grid-cols-4 gap-5 lg:grid-cols-6 xl:grid-cols-8">
                {installed.map((game, index) => (
                  <CoverCard
                    key={game.id}
                    game={installedAsBp(game)}
                    subtitle={game.console}
                    favorite={game.favorite}
                    favId={game.id}
                    focused={!overlayOpen && index === mainFocusIndex}
                    eager
                    onHover={hoverTo(index)}
                    onSelect={() => {
                      setMainFocusIndex(index);
                      setDetail(installedAsBp(game));
                    }}
                  />
                ))}
              </div>
              {installed.length === 0 && (
                <p className="mt-7 text-white/60">Nenhum jogo instalado ainda.</p>
              )}
            </>
          ) : section === "consoles" ? (
            <>
              <h1 className="text-4xl font-extrabold tracking-tight">Consoles</h1>
              <p className="mt-1.5 text-sm text-white/50">Escolha uma plataforma</p>
              <div className="mt-6 grid grid-cols-3 gap-x-6 gap-y-4 lg:grid-cols-6">
                {consoles
                  .filter((console_) => consoleLibraries[console_.name])
                  .map((console_, index) => (
                    <button
                      key={console_.name}
                      type="button"
                      data-bp
                      onMouseEnter={hoverTo(index)}
                      onClick={() => openConsole(console_.name)}
                      aria-label={consoleLibraries[console_.name]?.title ?? console_.name}
                      className="group flex aspect-[4/3] items-center justify-center rounded-2xl p-5 outline-none transition duration-300 focus:scale-[1.03] focus:bg-white/[0.06] focus:ring-2 focus:ring-white"
                    >
                      {consoleLogos[console_.name]?.src ? (
                        <FadeImage
                          src={consoleLogos[console_.name]?.src ?? ""}
                          alt=""
                          className="max-h-full max-w-full object-contain"
                        />
                      ) : (
                        <span
                          className="text-center text-lg font-extrabold"
                          style={{ color: console_.color }}
                        >
                          {consoleLibraries[console_.name]?.title ?? console_.name}
                        </span>
                      )}
                    </button>
                  ))}
              </div>
            </>
          ) : (
            <div className="flex h-full flex-col items-center justify-center text-center">
              {download.active || download.completed ? (
                <>
                  <span className="relative block aspect-[3/4] w-[clamp(170px,30vh,440px)] overflow-hidden rounded-[14px] shadow-2xl shadow-black/70">
                    <FadeImage
                      src={DOWNLOAD_COVER}
                      alt=""
                      priority
                      className="absolute inset-0 size-full object-cover object-top brightness-50 grayscale"
                    />
                    {/* A cor sobe na capa junto com o download. */}
                    <Image
                      src={DOWNLOAD_COVER}
                      alt=""
                      priority
                      className="absolute inset-0 size-full object-cover object-top transition-[clip-path] duration-1000"
                      style={{ clipPath: `inset(${100 - downloadPct}% 0 0 0)` }}
                    />
                  </span>
                  <h1 className="mt-7 text-[clamp(30px,5vh,72px)] leading-none font-extrabold tracking-[-0.03em]">
                    {DOWNLOAD_GAME_NAME}
                  </h1>
                  <p className="mt-3 text-lg text-white/75 tabular-nums">
                    {download.completed
                      ? "Pronto pra jogar"
                      : `${download.paused ? "Pausado" : "Baixando"} · ${downloadPct}%`}
                  </p>
                  {!download.completed && (
                    <button
                      type="button"
                      data-bp
                      onClick={toggleDownloadPaused}
                      className="mt-7 rounded-lg bg-white px-6 py-3 text-sm font-bold text-black outline-none focus:ring-2 focus:ring-violet-400"
                    >
                      {download.paused ? "Continuar download" : "Pausar download"}
                    </button>
                  )}
                </>
              ) : (
                <>
                  <h1 className="text-3xl font-extrabold tracking-tight">Nada baixando agora</h1>
                  <p className="mt-2 text-sm text-white/60">
                    Quando você baixar um jogo, ele aparece aqui com o progresso.
                  </p>
                  <button
                    type="button"
                    data-bp
                    onClick={() => changeSection("consoles")}
                    className="mt-7 rounded-lg bg-white px-6 py-3 text-sm font-bold text-black outline-none focus:ring-2 focus:ring-violet-400"
                  >
                    Escolher um jogo
                  </button>
                </>
              )}
            </div>
          )}
        </main>

        {/* Rodapé: os botões mudam com o controle na mão. */}
        <footer className="relative flex items-center justify-between px-14 pb-7">
          <p className="text-[14px] font-medium text-white/60">
            {padConnected ? "" : "Aperte um botão do controle pra conectar"}
          </p>
          <div className="flex items-center gap-7">
            {searchOpen ? (
              <>
                <BpPrompt input={input} glyph="select" label="Digitar" />
                <BpPrompt input={input} glyph="favorite" label="Apagar" />
                <BpPrompt input={input} glyph="search" label="Espaço" />
                <BpPrompt input={input} glyph="back" label="Fechar a busca" />
              </>
            ) : menuOpen ? (
              <>
                <BpPrompt input={input} glyph="select" label="Selecionar" />
                <BpPrompt input={input} glyph="back" label="Fechar o menu" />
              </>
            ) : (
              <>
                <BpPrompt input={input} glyph="select" label="Selecionar" />
                {!detail &&
                  (homeFocusIsGame || section === "biblioteca" || selectedConsole || results) && (
                    <BpPrompt input={input} glyph="favorite" label="Favoritar" />
                  )}
                {(detail || section !== "inicio" || selectedConsole || results) && (
                  <BpPrompt input={input} glyph="back" label="Voltar" />
                )}
                <BpPrompt input={input} glyph="menu" label="Menu" />
              </>
            )}
          </div>
        </footer>
      </div>

      {/* Busca com teclado na tela */}
      {searchOpen && (
        <div
          data-bp-overlay="true"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              if (event.isTrusted) sound("back");
              closeSearch();
            }
          }}
          className="absolute inset-0 z-20 bg-black/70 backdrop-blur-sm"
        >
          <div className="rise-in absolute top-24 left-10 w-[560px] max-w-[calc(100vw-5rem)] rounded-2xl bg-[#141419] p-6">
            <h2 className="text-xl font-extrabold">
              {selectedConsole ? `Buscar no ${catalogTitle}` : "Buscar em todos os jogos"}
            </h2>
            <div className="mt-4 flex h-14 items-center rounded-lg bg-black/60 px-4 text-lg">
              {query ? (
                <span className="min-w-0 truncate font-semibold">{query}</span>
              ) : (
                <span className="text-white/40">Digite o nome do jogo</span>
              )}
              <span className="ml-auto h-6 w-0.5 animate-pulse bg-white" aria-hidden="true" />
            </div>
            <div className="mt-4 flex flex-col gap-1.5">
              {BP_KEYBOARD_ROWS.map((row, rowIndex) => (
                <div key={rowIndex} className="grid grid-cols-10 gap-1.5">
                  {row.map((letter, colIndex) => {
                    const index = rowIndex * 10 + colIndex;
                    return (
                      <button
                        key={letter}
                        type="button"
                        data-bp
                        onMouseEnter={hoverTo(index)}
                        onClick={() => {
                          setOverlayFocusIndex(index);
                          appendQuery(letter);
                        }}
                        className="flex h-12 items-center justify-center rounded-md bg-white/[0.08] text-[15px] font-bold outline-none focus:bg-white focus:text-black"
                      >
                        {letter}
                      </button>
                    );
                  })}
                </div>
              ))}
              <div className="grid grid-cols-10 gap-1.5">
                <button
                  type="button"
                  data-bp
                  onMouseEnter={hoverTo(40)}
                  onClick={() => {
                    setOverlayFocusIndex(40);
                    appendQuery(" ");
                  }}
                  className="col-span-2 flex h-12 items-center justify-center rounded-md bg-white/[0.08] text-sm font-bold outline-none focus:bg-white focus:text-black"
                >
                  Espaço
                </button>
                <button
                  type="button"
                  data-bp
                  onMouseEnter={hoverTo(41)}
                  onClick={() => {
                    setOverlayFocusIndex(41);
                    setQuery((q) => q.slice(0, -1));
                  }}
                  className="col-span-2 flex h-12 items-center justify-center rounded-md bg-white/[0.08] text-sm font-bold outline-none focus:bg-white focus:text-black"
                >
                  Apagar
                </button>
                <button
                  type="button"
                  data-bp
                  onMouseEnter={hoverTo(42)}
                  onClick={() => {
                    setOverlayFocusIndex(42);
                    setQuery("");
                  }}
                  className="col-span-2 flex h-12 items-center justify-center rounded-md bg-white/[0.08] text-sm font-bold outline-none focus:bg-white focus:text-black"
                >
                  Limpar
                </button>
                <button
                  type="button"
                  data-bp
                  disabled={normalizeSearch(query).length < 2 || searching}
                  onMouseEnter={hoverTo(43)}
                  onClick={() => {
                    setOverlayFocusIndex(43);
                    void runSearch();
                  }}
                  className="col-span-4 flex h-12 items-center justify-center rounded-md bg-white/[0.08] text-sm font-bold outline-none focus:bg-white focus:text-black disabled:opacity-40"
                >
                  {searching ? "Buscando…" : "Ver resultados"}
                </button>
              </div>
            </div>
          </div>
          <div className="absolute top-56 right-16 hidden text-right lg:block">
            <p className="text-[15px] text-white/80">Escreva pelo menos 2 letras.</p>
            <p className="mt-1 text-[15px] text-white/80">
              {selectedConsole
                ? `A busca olha só o ${catalogTitle}.`
                : "A busca olha todos os consoles."}
            </p>
          </div>
        </div>
      )}

      {/* Detalhe do jogo */}
      {detail && (
        <div
          data-bp-overlay="true"
          onClick={(event) => {
            // Mouse/toque também sai do detalhe: clicar fora fecha
            // (antes só Esc/B do controle fechavam).
            if (event.target === event.currentTarget) {
              if (event.isTrusted) sound("back");
              setDetail(null);
            }
          }}
          className="absolute inset-0 z-20 flex items-end px-14 pt-24 pb-[13vh]"
        >
          <div className="bp-detail-in flex w-[min(1240px,100%)] items-end gap-12">
            <FadeImage
              src={detail.cover}
              alt=""
              priority
              className="aspect-[3/4] w-[clamp(180px,29vh,420px)] shrink-0 rounded-[12px] bg-[#101014] object-cover object-top shadow-2xl"
            />
            <div className="min-w-0">
              {detailLogo ? (
                <FadeImage
                  src={detailLogo}
                  alt={detail.console}
                  priority
                  className="h-9 object-contain"
                />
              ) : (
                <p className="text-sm font-bold tracking-wide text-white/50 uppercase">
                  {detail.console}
                </p>
              )}
              <h2 className="mt-4 text-[clamp(38px,7.4vh,112px)] leading-[0.98] font-extrabold tracking-[-0.035em] text-balance">
                {detail.title}
              </h2>
              <p className="mt-5 text-lg text-white/70">
                {detailInstalled
                  ? `Instalado neste PC${
                      BP_HOME_PLAYED_MINUTES[detailInstalled.id]
                        ? ` · ${BP_HOME_PLAYED_MINUTES[detailInstalled.id]} min jogados`
                        : ""
                    }${
                      relativePlayed(detailInstalled.lastPlayedAt)
                        ? ` · Última vez ${relativePlayed(detailInstalled.lastPlayedAt)}`
                        : ""
                    }`
                  : `Disponível no catálogo${
                      detail.badge
                        ? ` · ${planName({ badge: detail.badge, platform: detail.console })}`
                        : ""
                    }${
                      locked(detail.console)
                        ? `. ${detail.console} vem no ${PLANS[planOf(detail.console)].name}.`
                        : ""
                    }`}
              </p>
              <div className="mt-8 flex items-center gap-3">
                <button
                  type="button"
                  data-bp
                  data-bp-own-sound={detailInstalled ? true : undefined}
                  onMouseEnter={hoverTo(0)}
                  onClick={() => {
                    setOverlayFocusIndex(0);
                    if (detailInstalled) startLaunch(detailInstalled);
                    else if (locked(detail.console)) {
                      const produto = planOf(detail.console);
                      void navigate({ to: "/comprar", search: { produto } });
                    }
                    else {
                      toast(
                        "O download acontece no app Windows; nesta versão web é só o catálogo.",
                      );
                    }
                  }}
                  className="inline-flex h-[54px] items-center gap-2.5 rounded-md bg-white px-9 text-base font-bold text-black outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-black"
                >
                  {!detailInstalled && locked(detail.console) && <Lock className="size-4" aria-hidden="true" />}
                  {detailInstalled ? "Jogar" : "Baixar"}
                </button>
                <button
                  type="button"
                  data-bp
                  data-bp-own-sound
                  data-fav-id={detailInstalled?.id}
                  data-fav-key={detailInstalled ? undefined : `${detail.console}|${detail.title}`}
                  onMouseEnter={hoverTo(1)}
                  onClick={(event) => {
                    // Direto no jogo aberto: depender do foco fazia o
                    // clique/toque sem hover não favoritar nada.
                    if (event.isTrusted) sound("favorite");
                    setOverlayFocusIndex(1);
                    favoriteGame(detail);
                  }}
                  className="h-[54px] rounded-md bg-[#26262b]/90 px-9 text-base font-bold outline-none focus:bg-white focus:text-black"
                >
                  Favoritar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Menu lateral */}
      {menuOpen && (
        <div
          data-bp-overlay="true"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              if (event.isTrusted) sound("back");
              setMenuOpen(false);
            }
          }}
          className="absolute inset-0 z-20 bg-black/60 backdrop-blur-sm"
        >
          <aside className="invite-slide-in absolute top-0 right-0 flex h-full w-[380px] max-w-[90vw] flex-col bg-[#121217] px-7 py-8">
            <div className="flex items-center gap-3.5">
              <IdentityAvatar
                identity={identity}
                comfortBadge="sm"
                className="size-12 bg-[#2a3f8f] text-base font-bold"
              />
              <div>
                <p className="text-[15px] font-bold">
                  {identity.name}
                  <span className="font-medium text-white/50">#{identity.tag}</span>
                </p>
                <p className="text-[13px] text-white/50">
                  {clock} · {padConnected ? "Controle conectado" : "Sem controle"}
                </p>
              </div>
            </div>
            <nav
              className="mt-8 flex flex-col gap-1 border-t border-white/10 pt-5"
              aria-label="Menu do Big Picture"
            >
              {[
                { label: "Continuar", action: () => setMenuOpen(false) },
                {
                  label: "Buscar jogos",
                  action: () => {
                    setMenuOpen(false);
                    setSearchOpen(true);
                  },
                },
                { label: "Downloads", action: () => changeSection("downloads") },
                {
                  label: "Mapear controle",
                  action: () => {
                    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
                    void navigate({ to: "/controle" });
                  },
                },
              ].map((item, index) => (
                <button
                  key={item.label}
                  type="button"
                  data-bp
                  onMouseEnter={hoverTo(index)}
                  onClick={() => {
                    setOverlayFocusIndex(index);
                    item.action();
                  }}
                  className="rounded-lg px-4 py-3.5 text-left text-[15px] font-bold outline-none focus:bg-white focus:text-black"
                >
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                data-bp
                aria-pressed={settings.bigPictureIntro}
                onMouseEnter={hoverTo(4)}
                onClick={() => {
                  setOverlayFocusIndex(4);
                  updateSettings({ bigPictureIntro: !settings.bigPictureIntro });
                }}
                className="group flex items-center justify-between gap-3 rounded-lg px-4 py-3.5 text-left text-[15px] font-bold outline-none focus:bg-white focus:text-black"
              >
                Intro ao entrar
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-1 text-xs font-bold",
                    settings.bigPictureIntro
                      ? "bg-violet-500/20 text-violet-200 group-focus:bg-violet-500 group-focus:text-white"
                      : "bg-black/50 text-white/40 group-focus:bg-black/10 group-focus:text-black/50",
                  )}
                >
                  {settings.bigPictureIntro ? "Ligada" : "Desligada"}
                </span>
              </button>
              <div className="my-3 border-t border-white/10" />
              <button
                type="button"
                data-bp
                onMouseEnter={hoverTo(5)}
                onClick={() => {
                  setOverlayFocusIndex(5);
                  exit();
                }}
                className="rounded-lg px-4 py-3.5 text-left text-[15px] font-bold outline-none focus:bg-white focus:text-black"
              >
                Sair do Big Picture
              </button>
              <button
                type="button"
                data-bp
                onMouseEnter={hoverTo(6)}
                onClick={() => {
                  setOverlayFocusIndex(6);
                  toast("Fechar o launcher é no app Windows; aqui é só fechar a aba.");
                }}
                className="rounded-lg px-4 py-3.5 text-left text-[15px] font-bold text-red-300 outline-none focus:bg-white focus:text-black"
              >
                Fechar o launcher
              </button>
            </nav>
            <p className="mt-auto flex items-center gap-2 text-[13px] text-white/40">
              <Menu className="size-4" aria-hidden="true" /> Big Picture do Vyron
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}
