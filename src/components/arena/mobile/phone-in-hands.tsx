import type { ReactNode } from "react";
import { assetUrl } from "@/lib/assets";
import "./mobile-page.css";

const HANDS_PHOTO = "/images/mobile-hands-cinematic.webp";
/** A tela do celular na foto das mãos (1672 x 941). */
const SCREEN = { x: 881, y: 281, width: 614, height: 297 };
/** Contorno dos dois polegares: o jogo passa por baixo deles. */
const THUMBS =
  "M872 559C874.2 556.3 880.1 547.9 883.7 541.8 887.2 535.8 889.9 529 893.7 522.8 897.5 516.7 901.3 510 906.3 504.9 911.4 499.8 918.6 497 924 492 929.5 487 934.5 480.9 939 475 943.5 469.2 947.3 463 951 456.8 954.7 450.6 958.7 444.6 961.1 437.9 963.6 431.2 965.8 423.7 965.8 416.6 965.7 409.5 964.6 401.1 960.9 395.4 957.3 389.8 950.1 384.1 943.8 382.6 937.5 381 929.5 383.1 923.2 386.1 916.9 389 911.6 395.5 906 400.5 900.4 405.5 895 410.9 889.4 415.9 883.7 420.9 875.1 428.1 872.2 430.5H840V559ZM1505 418C1501.9 417.4 1493 415.2 1487.4 411.7 1481.8 408.2 1476.5 402.3 1471.1 397.6 1465.6 392.9 1460.7 386.9 1454.7 383.5 1448.8 380 1441.5 376.2 1435.4 377 1429.3 377.8 1422 383.2 1418.1 388.4 1414.2 393.6 1412.4 401.4 1412 408.1 1411.6 414.8 1413.7 422.2 1415.9 428.7 1418.2 435.2 1422.1 441 1425.5 447 1428.8 453 1432.2 459 1436.2 464.7 1440.2 470.5 1444.6 476.5 1449.6 481.4 1454.7 486.3 1461 490 1466.4 494.1 1471.8 498.2 1477.7 501 1482 505.9 1486.3 510.9 1488.6 518.2 1492.4 523.9 1496.1 529.5 1502.7 537.1 1504.8 539.8H1540V418Z";
/** Botões em volta do polegar direito; o dedo cobre dois deles. */
const BUTTONS = [
  { label: "Y", x: 1421, y: 403 },
  { label: "X", x: 1384, y: 440 },
  { label: "B", x: 1458, y: 440 },
  { label: "A", x: 1421, y: 477 },
];

export type PhoneGame = { id: string; image: string };

/**
 * A foto das mãos com o jogo de verdade na tela. Sem jogo, o celular
 * fica na espera, com a logo. `children` entra no vão embaixo dele.
 */
export function PhoneInHands({
  game,
  emptyText,
  chips,
  children,
}: {
  game: PhoneGame | null;
  /** O que o celular diz enquanto não tem jogo na tela. */
  emptyText: string;
  chips?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="cl-photo">
      <img
        src={assetUrl(HANDS_PHOTO)}
        alt=""
        draggable={false}
        fetchPriority="high"
        className="cl-hands"
      />
      <svg viewBox="0 0 1672 941" aria-hidden="true" className="cl-phone">
        <defs>
          <mask id="cl-phone-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="1672" height="941">
            <rect {...SCREEN} rx="37" fill="#fff" />
            <path d={THUMBS} fill="#000" />
          </mask>
          <filter id="cl-thumb-shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
          <linearGradient id="cl-glass" x1="0" y1="0" x2="0.4" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.1" />
            <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="cl-wait" cx="0.5" cy="0.5" r="0.7">
            <stop offset="0" stopColor="#2c1a55" />
            <stop offset="1" stopColor="#0a0713" />
          </radialGradient>
        </defs>
        <g mask="url(#cl-phone-mask)">
          <rect {...SCREEN} fill="url(#cl-wait)" />
          {game ? (
            <g key={game.id} className="cl-game">
              <image
                href={game.image}
                {...SCREEN}
                preserveAspectRatio="xMidYMid slice"
                onError={(event) => {
                  event.currentTarget.style.visibility = "hidden";
                }}
              />
              <g className="cl-touch">
                <circle cx="941" cy="418" r="52" />
                <circle cx="947" cy="410" r="25" className="cl-touch-on" />
                {BUTTONS.map(({ label, x, y }) => (
                  <g key={label}>
                    <circle
                      cx={x}
                      cy={y}
                      r="17"
                      className={label === "Y" ? "cl-touch-on" : undefined}
                    />
                    <text x={x} y={y + 5.5}>
                      {label}
                    </text>
                  </g>
                ))}
              </g>
            </g>
          ) : (
            <g className="cl-game">
              <image
                href={assetUrl("/images/vyron-logo.svg")}
                x="1143"
                y="352"
                width="90"
                height="90"
              />
              <text x="1188" y="478" className="cl-wait-text">
                {emptyText}
              </text>
            </g>
          )}
          <path
            d={THUMBS}
            transform="translate(3 6)"
            filter="url(#cl-thumb-shadow)"
            fill="#000"
            opacity="0.6"
          />
          <rect {...SCREEN} fill="url(#cl-glass)" />
        </g>
      </svg>
      {chips}
      {children && <div className="cl-under">{children}</div>}
    </div>
  );
}
