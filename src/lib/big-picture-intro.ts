import { getSettings } from "@/lib/settings";

/**
 * Carregamento da intro do Big Picture.
 *
 * O vídeo embutido tem ~5,9 MB de base64: se ele entrar no bundle da
 * rota, clicar em "Big Picture" espera baixar/parsear tudo isso. Aqui
 * ele só é importado sob demanda — pré-carregado ao passar o mouse ou
 * focar o item no menu lateral, e nem isso quando a intro está
 * desligada nas Configurações (aí a entrada é direto na tela).
 */
export type BigPictureIntroAssets = {
  video: string;
  poster: string;
};

let assets: BigPictureIntroAssets | null = null;
let loading: Promise<BigPictureIntroAssets> | null = null;
let warmed = false;

/** Assets já carregados, sem esperar nada (null se ainda não). */
export function peekBigPictureIntro(): BigPictureIntroAssets | null {
  return assets;
}

export function loadBigPictureIntro(): Promise<BigPictureIntroAssets> {
  if (assets) return Promise.resolve(assets);
  loading ??= import("./big-picture-intro-video")
    .then((mod) => {
      assets = { video: mod.bigPictureIntroVideo, poster: mod.bigPictureIntroPoster };
      return assets;
    })
    .catch((error: unknown) => {
      // Falha transitória (rede/deploy trocou o chunk) não pode
      // ficar cacheada: sem limpar, toda entrada seguinte reusava a
      // mesma promise rejeitada e a intro nunca mais tocava.
      loading = null;
      throw error;
    });
  return loading;
}

/**
 * Aquece a intro antes do clique: baixa o chunk do vídeo e deixa um
 * elemento de vídeo decodificando o começo, pra entrada não esperar.
 * Não faz nada com a intro desligada. Retorna se disparou o preload.
 */
export function preloadBigPictureIntro(): boolean {
  if (typeof window === "undefined") return false;
  if (!getSettings().bigPictureIntro) return false;
  void loadBigPictureIntro()
    .then(({ video }) => {
      if (warmed) return;
      warmed = true;
      const el = document.createElement("video");
      el.muted = true;
      el.playsInline = true;
      el.preload = "auto";
      // Aquecimento que falhou pode tentar de novo no próximo hover.
      el.onerror = () => {
        warmed = false;
      };
      el.src = video;
      el.load();
    })
    .catch(() => {
      /* sem preload, a intro carrega na entrada mesmo */
    });
  return true;
}
