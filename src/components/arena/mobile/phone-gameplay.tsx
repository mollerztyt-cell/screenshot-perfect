/**
 * Trechos de jogo pra tela do celular. Cada trecho diz de onde até onde
 * tocar e o que os polegares fazem nele, em segundos do próprio vídeo.
 */
export type PhoneButton = "Y" | "X" | "B" | "A";

export type Take = {
  from: number;
  to: number;
  /** Pra onde o analógico vai (-1 a 1), a partir de cada instante. */
  stick: Array<{ at: number; x: number; y: number }>;
  /** Toques nos botões, no instante em que a ação aparece. */
  taps: Array<{ at: number; button: PhoneButton }>;
};

export type Gameplay = {
  src: string;
  speed: number;
  /** Enquadramento e luz, pra gravação quadrada, com borda ou escura. */
  look?: { position?: string; zoom?: number; light?: number };
  takes: Take[];
};

/**
 * Trailer oficial da Capcom, tocado direto do endereço da Steam. Pra pôr
 * uma gravação própria, troque o `src` e refaça os trechos.
 */
const RESIDENT_EVIL_4: Gameplay = {
  src: "https://video.akamai.steamstatic.com/store_trailers/2030736/movie480.mp4",
  speed: 0.85,
  takes: [
    {
      from: 37,
      to: 37.8,
      stick: [
        { at: 37, x: 0.1, y: -0.9 },
        { at: 37.45, x: 0.35, y: -0.85 },
      ],
      taps: [],
    },
    {
      from: 40.7,
      to: 41.26,
      stick: [
        { at: 40.7, x: 0.25, y: -1 },
        { at: 41, x: -0.1, y: -1 },
      ],
      taps: [{ at: 40.8, button: "A" }],
    },
    {
      from: 48.26,
      to: 49.96,
      stick: [
        { at: 48.26, x: -0.25, y: 0.1 },
        { at: 48.6, x: 0.35, y: -0.1 },
        { at: 48.95, x: 0.1, y: 0.15 },
        { at: 49.2, x: 0.75, y: 0 },
        { at: 49.45, x: -0.2, y: 0.1 },
      ],
      taps: [
        { at: 48.4, button: "X" },
        { at: 48.83, button: "X" },
        { at: 49.33, button: "X" },
      ],
    },
    {
      from: 69,
      to: 70.22,
      stick: [
        { at: 69, x: -0.1, y: -0.9 },
        { at: 69.5, x: 0.2, y: -0.95 },
        { at: 69.95, x: -0.15, y: -0.9 },
      ],
      taps: [],
    },
    {
      from: 80.04,
      to: 81.46,
      stick: [
        { at: 80.04, x: 0.3, y: -0.2 },
        { at: 80.45, x: 0.05, y: 0.1 },
        { at: 80.8, x: -0.35, y: 0.1 },
        { at: 81.15, x: 0, y: 0.9 },
      ],
      taps: [
        { at: 80.58, button: "X" },
        { at: 81, button: "X" },
      ],
    },
  ],
};

/** Luta com o Colosso, da demonstração da Sony, tocada do Internet Archive. */
const GOD_OF_WAR_II: Gameplay = {
  src: "https://archive.org/download/g4tv.com-video15045/tf_gowiifirstbossbattle_flv.mp4",
  speed: 1,
  look: { position: "50% 61%", light: 1.15 },
  takes: [
    {
      from: 13,
      to: 22.6,
      stick: [
        { at: 13, x: 0.55, y: -0.65 },
        { at: 13.55, x: 0.5, y: -0.1 },
        { at: 14.5, x: 0.25, y: 0 },
        { at: 15.1, x: 0.55, y: -0.1 },
        { at: 16.1, x: 0.2, y: -0.15 },
        { at: 16.9, x: 0, y: 0 },
        { at: 18.1, x: 0.1, y: 0.85 },
        { at: 19, x: -0.7, y: 0.5 },
        { at: 19.6, x: -0.9, y: -0.15 },
        { at: 20.6, x: -0.55, y: -0.7 },
        { at: 21.5, x: -0.85, y: -0.35 },
      ],
      taps: [
        { at: 13.6, button: "X" },
        { at: 14.05, button: "X" },
        { at: 14.55, button: "Y" },
        { at: 15.05, button: "X" },
        { at: 15.4, button: "X" },
        { at: 15.75, button: "Y" },
        { at: 16.15, button: "Y" },
        { at: 16.7, button: "X" },
        { at: 19.6, button: "A" },
      ],
    },
    {
      from: 32.9,
      to: 42.9,
      stick: [
        { at: 32.9, x: 0.15, y: -0.5 },
        { at: 33.6, x: -0.55, y: -0.15 },
        { at: 34.5, x: -0.3, y: 0.05 },
        { at: 35.1, x: -0.6, y: 0 },
        { at: 36.2, x: 0, y: -0.1 },
        { at: 37, x: -0.45, y: 0.1 },
        { at: 37.7, x: 0.05, y: 0.75 },
        { at: 38.3, x: -0.1, y: 0.95 },
        { at: 39.4, x: -0.6, y: 0.35 },
        { at: 39.7, x: -0.75, y: 0 },
        { at: 40.5, x: -0.4, y: 0.2 },
        { at: 41, x: -0.75, y: 0 },
        { at: 41.9, x: -0.35, y: 0.8 },
        { at: 42.4, x: 0.25, y: 0.85 },
      ],
      taps: [
        { at: 33.65, button: "X" },
        { at: 34.25, button: "X" },
        { at: 34.6, button: "Y" },
        { at: 35.1, button: "X" },
        { at: 35.4, button: "X" },
        { at: 35.8, button: "Y" },
        { at: 36.1, button: "Y" },
        { at: 36.45, button: "Y" },
        { at: 37.05, button: "Y" },
        { at: 39.7, button: "X" },
        { at: 40.1, button: "X" },
        { at: 40.5, button: "Y" },
        { at: 40.95, button: "X" },
        { at: 41.3, button: "X" },
        { at: 41.6, button: "X" },
      ],
    },
  ],
};

/**
 * Gravação de um jogador, tocada do Internet Archive. É a primeira a
 * trocar por uma gravação própria.
 */
const THE_WARRIORS: Gameplay = {
  src: "https://archive.org/download/LP_The_Warriors/warriors_04.mp4",
  speed: 1,
  look: { position: "50% 62%", zoom: 1.12, light: 1.9 },
  takes: [
    {
      from: 562.55,
      to: 567.85,
      stick: [
        { at: 562.55, x: 0.4, y: -0.9 },
        { at: 563.6, x: 0.05, y: -1 },
        { at: 564.2, x: 0.6, y: -0.75 },
        { at: 565, x: 0.15, y: -1 },
        { at: 565.7, x: -0.1, y: -1 },
        { at: 566.75, x: 0.8, y: -0.55 },
        { at: 567.4, x: 0.15, y: -0.95 },
      ],
      taps: [],
    },
    {
      from: 579.2,
      to: 593.35,
      stick: [
        { at: 579.2, x: -0.45, y: -0.8 },
        { at: 579.9, x: 0.05, y: -1 },
        { at: 580.9, x: -0.7, y: -0.65 },
        { at: 581.5, x: 0, y: -1 },
        { at: 582.3, x: -0.65, y: -0.7 },
        { at: 583.2, x: 0.35, y: -0.9 },
        { at: 584, x: 0, y: -1 },
        { at: 585.2, x: 0.2, y: -0.95 },
        { at: 586.5, x: 0.45, y: -0.85 },
        { at: 587.3, x: 0, y: -1 },
        { at: 588.5, x: 0.4, y: -0.9 },
        { at: 589.4, x: 0.85, y: -0.4 },
        { at: 590.1, x: 0.1, y: -0.6 },
        { at: 590.5, x: 0.3, y: -0.1 },
        { at: 591.6, x: 0.5, y: 0.05 },
        { at: 592.4, x: -0.3, y: 0.1 },
        { at: 592.9, x: -0.5, y: -0.3 },
      ],
      taps: [
        { at: 586.5, button: "A" },
        { at: 590.45, button: "X" },
        { at: 591.05, button: "X" },
        { at: 591.4, button: "X" },
        { at: 591.75, button: "Y" },
        { at: 592.2, button: "X" },
        { at: 592.55, button: "X" },
        { at: 593.05, button: "Y" },
      ],
    },
  ],
};

/** Por id do jogo instalado. Jogo sem trecho mostra a arte parada. */
const GAMEPLAY: Record<string, Gameplay> = {
  "god-of-war-ii-ps2": GOD_OF_WAR_II,
  "resident-evil-4-ps2": RESIDENT_EVIL_4,
  "example-the-warriors-ps2": THE_WARRIORS,
};

export function gameplayFor(gameId: string): Gameplay | undefined {
  return GAMEPLAY[gameId];
}

/** Todos os vídeos, pra pré-carregar os outros jogos em segundo plano. */
export const ALL_GAMEPLAY: Gameplay[] = [...new Set(Object.values(GAMEPLAY))];

/**
 * Liga um player uma única vez, já apontando pro trecho (`#t=`): o
 * navegador pede direto aquele pedaço do arquivo em vez de baixar do
 * começo e descartar ao buscar. Player já ligado nunca troca de `src`,
 * então o que já baixou fica no cache ao trocar de jogo e voltar.
 */
export function armPhoneVideo(
  video: HTMLVideoElement | undefined,
  gameplay: Gameplay,
  takeIndex: number,
) {
  if (!video) return;
  if (video.dataset["armed"]) {
    // Já ligado e suspenso: só retoma o download, sem trocar o `src`.
    video.preload = "auto";
    return;
  }
  const take = gameplay.takes[takeIndex % gameplay.takes.length];
  video.dataset["armed"] = "1";
  video.muted = true;
  video.preload = "auto";
  video.src = take ? `${gameplay.src}#t=${take.from}` : gameplay.src;
}

/** Pré-carrega o primeiro trecho de um jogo (passar o mouse na capinha). */
export function warmPhoneGameplay(gameplay: Gameplay | undefined) {
  if (!gameplay || typeof document === "undefined") return;
  const pair = document.querySelectorAll<HTMLVideoElement>(
    `video[data-gameplay="${CSS.escape(gameplay.src)}"]`,
  );
  armPhoneVideo(pair[0], gameplay, 0);
  armPhoneVideo(pair[1], gameplay, 1);
}
