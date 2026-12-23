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

export type Gameplay = { src: string; speed: number; takes: Take[] };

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

/** Por id do jogo instalado. Jogo sem trecho mostra a arte parada. */
const GAMEPLAY: Record<string, Gameplay> = {
  "resident-evil-4-ps2": RESIDENT_EVIL_4,
};

export function gameplayFor(gameId: string): Gameplay | undefined {
  return GAMEPLAY[gameId];
}
