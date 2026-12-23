import { useState, type ReactNode } from "react";
import { Check } from "lucide-react";
import { assetUrl } from "@/lib/assets";
import { usePhoneGame } from "@/components/arena/store/store-scenes";
import { cn } from "@/lib/utils";

/**
 * Embaixo do Mobile na Loja: primeiro por que comprar, depois como liga.
 * Cada passo é uma cena que mostra o que a pessoa vai fazer.
 */

/* ------------------------------------------------------------------ */
/* Por que comprar                                                      */
/* ------------------------------------------------------------------ */

const GAINS = [
  {
    title: "Mesmo save",
    description: "Parou no PC? Continua no celular, do mesmo ponto.",
  },
  {
    title: "0 GB de jogo",
    description: "O jogo roda no seu PC. No celular não precisa baixar nenhum.",
  },
  {
    title: "Até 60 fps",
    description: "Imagem de até 1080p. Com Wi‑Fi de 5 GHz fica melhor ainda.",
  },
];

/* ------------------------------------------------------------------ */
/* Os três passos                                                       */
/* ------------------------------------------------------------------ */

const QR_SIZE = 25;

/** Código de exemplo, igual ao da tela Celular: não conecta em nada. */
const QR_PATH = (() => {
  let path = "";
  for (let y = 0; y < QR_SIZE; y++) {
    for (let x = 0; x < QR_SIZE; x++) {
      const corner = (x < 7 && y < 7) || (x >= QR_SIZE - 7 && y < 7) || (x < 7 && y >= QR_SIZE - 7);
      const cx = x < 7 ? x : x - (QR_SIZE - 7);
      const cy = y < 7 ? y : y - (QR_SIZE - 7);
      const ring = cx === 0 || cx === 6 || cy === 0 || cy === 6;
      const center = cx >= 2 && cx <= 4 && cy >= 2 && cy <= 4;
      const on = corner ? ring || center : (x * 31 + y * 17 + x * y * 7) % 11 < 5;
      if (on) path += `M${x} ${y}h1v1h-1z`;
    }
  }
  return path;
})();

function QrCode() {
  return (
    <svg
      viewBox={`-2 -2 ${QR_SIZE + 4} ${QR_SIZE + 4}`}
      shapeRendering="crispEdges"
      className="ls-qr"
    >
      <rect x="-2" y="-2" width={QR_SIZE + 4} height={QR_SIZE + 4} fill="#fff" />
      <path d={QR_PATH} fill="#0b0b12" />
    </svg>
  );
}

function ScanScene() {
  return (
    <div className="ls-shot" aria-hidden="true">
      <div className="ls-pc ls-pc-code">
        <QrCode />
      </div>
      <div className="ls-cell ls-cell-tall">
        <div className="ls-finder">
          <QrCode />
          <span className="ls-scan" />
        </div>
        <span className="ls-found">
          <Check strokeWidth={3.5} />
        </span>
      </div>
    </div>
  );
}

function SignalScene({ game }: { game: string | null }) {
  return (
    <div className="ls-shot" aria-hidden="true">
      <svg viewBox="0 0 400 300" className="ls-signal">
        <path d="M196 92C300 74 344 120 316 176" className="ls-signal-line" />
        <path d="M196 92C300 74 344 120 316 176" pathLength="100" className="ls-signal-pulse" />
      </svg>
      <div className="ls-pc ls-pc-game">{game && <img src={game} alt="" draggable={false} />}</div>
      <div className="ls-cell ls-cell-wide ls-cell-far">
        {game && <img src={game} alt="" draggable={false} />}
      </div>
    </div>
  );
}

function Gamepad() {
  return (
    <svg viewBox="0 0 240 160" className="ls-pad">
      <defs>
        <linearGradient id="ls-pad-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a4758" />
          <stop offset="1" stopColor="#1b1922" />
        </linearGradient>
      </defs>
      <path
        d="M62 22C74 16 90 22 98 26H142C150 22 166 16 178 22 204 34 228 96 226 126 225 146 206 152 192 140 178 128 170 112 158 106H82C70 112 62 128 48 140 34 152 15 146 14 126 12 96 36 34 62 22Z"
        fill="url(#ls-pad-body)"
        stroke="rgb(255 255 255 / 0.3)"
        strokeWidth="1.5"
      />
      <path d="M56 46h11v11h11v11H67v11H56V68H45V57h11z" fill="#0f0e15" />
      <g fill="#0f0e15">
        <circle cx="178" cy="48" r="7.5" />
        <circle cx="163" cy="63" r="7.5" />
        <circle cx="193" cy="63" r="7.5" />
      </g>
      <circle cx="178" cy="78" r="7.5" className="ls-pad-press" />
      {[92, 148].map((x) => (
        <g key={x}>
          <circle cx={x} cy="88" r="16" fill="#0f0e15" />
          <circle cx={x} cy="87" r="11" fill="#3b3847" />
        </g>
      ))}
      <circle cx="120" cy="50" r="7" className="ls-pad-on" />
    </svg>
  );
}

function PlayScene({ game, pad }: { game: string | null; pad: boolean }) {
  return (
    <div className="ls-shot" aria-hidden="true" data-pad={pad ? "" : undefined}>
      <div className="ls-cell ls-cell-wide ls-cell-near">
        {game && <img src={game} alt="" draggable={false} />}
        <span className="ls-tap ls-tap-stick" />
        <span className="ls-tap ls-tap-x">X</span>
        <span className="ls-tap ls-tap-y">Y</span>
        <span className="ls-tap ls-tap-a">A</span>
        <span className="ls-tap ls-tap-b">B</span>
      </div>
      <Gamepad />
    </div>
  );
}

function Step({
  number,
  title,
  scene,
  children,
}: {
  number: number;
  title: string;
  scene: ReactNode;
  children: ReactNode;
}) {
  return (
    <li>
      {scene}
      <h3>
        <span>{number}</span> {title}
      </h3>
      {children}
    </li>
  );
}

export function MobileDetails() {
  const game = usePhoneGame() ?? assetUrl("/images/comfort-clarity.webp");
  const [pad, setPad] = useState(false);
  return (
    <>
      <section aria-labelledby="ls-gains-title">
        <h2 id="ls-gains-title" className="ls-h2">
          O PC faz a força, o celular só diverte
        </h2>
        <ul className="ls-gains">
          {GAINS.map(({ title, description }) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{description}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="ls-steps-title">
        <h2 id="ls-steps-title" className="ls-h2">
          Três passos e você já tá jogando
        </h2>
        <ol className="ls-walk">
          <Step number={1} title="Aponte pro código" scene={<ScanScene />}>
            <p>Baixe o Vyron Mobile no Android e leia o código na tela do PC. Leva 2 minutos.</p>
          </Step>
          <Step number={2} title="Fique na mesma rede" scene={<SignalScene game={game} />}>
            <p>PC e celular no mesmo Wi‑Fi, em qualquer canto da casa.</p>
          </Step>
          <Step number={3} title="Jogue do seu jeito" scene={<PlayScene game={game} pad={pad} />}>
            <p>Pelo toque ou com um controle Bluetooth.</p>
            <div role="group" aria-label="Como jogar no celular" className="ls-pick">
              {[
                { value: false, label: "Na tela" },
                { value: true, label: "No controle" },
              ].map(({ value, label }) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={pad === value}
                  onClick={() => setPad(value)}
                  className={cn("ls-pick-option", pad === value && "ls-pick-on")}
                >
                  {label}
                </button>
              ))}
            </div>
          </Step>
        </ol>
      </section>
    </>
  );
}
