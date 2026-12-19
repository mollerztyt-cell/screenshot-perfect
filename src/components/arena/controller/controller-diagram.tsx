import { cn } from "@/lib/utils";
import type { PadKind, PadState } from "./use-gamepads";

const faceLabels: Record<PadKind, [string, string, string, string]> = {
  xbox: ["A", "B", "X", "Y"],
  playstation: ["✕", "○", "□", "△"],
  nintendo: ["B", "A", "Y", "X"],
  generic: ["A", "B", "X", "Y"],
};

const IDLE = "#585466";
const ACTIVE = "var(--color-primary)";

type Props = { pad: PadState | undefined; className?: string };

export function ControllerDiagram({ pad, className }: Props) {
  const v = (i: number) => pad?.values[i] ?? 0;
  const on = (i: number) => v(i) > 0.5;
  const stroke = (active: boolean) => (active ? ACTIVE : IDLE);
  const axis = (i: number) => (pad?.axes[i] ?? 0) * 13;
  const labels = faceLabels[pad?.kind ?? "generic"];
  const shoulderLabels = pad?.kind === "playstation" ? ["L2", "R2", "L1", "R1"] : pad?.kind === "nintendo" ? ["ZL", "ZR", "L", "R"] : ["LT", "RT", "LB", "RB"];

  const face = [
    { i: 3, cx: 392, cy: 112, label: labels[3] },
    { i: 2, cx: 362, cy: 142, label: labels[2] },
    { i: 1, cx: 422, cy: 142, label: labels[1] },
    { i: 0, cx: 392, cy: 172, label: labels[0] },
  ];

  const dpad = [
    { i: 12, x: 118, y: 112 },
    { i: 13, x: 118, y: 152 },
    { i: 14, x: 98, y: 132 },
    { i: 15, x: 138, y: 132 },
  ];

  return (
    <svg
      viewBox="0 -18 520 398"
      className={cn("w-full", className)}
      role="img"
      aria-label={pad ? `Diagrama do ${pad.id}` : "Diagrama do controle"}
    >
      <defs>
        <linearGradient id="pad-body" x1="0%" y1="0%" x2="18%" y2="100%">
          <stop offset="0%" stopColor="#33313f" />
          <stop offset="36%" stopColor="#1c1b25" />
          <stop offset="78%" stopColor="#121119" />
          <stop offset="100%" stopColor="#24202e" />
        </linearGradient>
        <radialGradient id="pad-light" cx="50%" cy="5%" r="90%">
          <stop offset="0%" stopColor="#a778f5" stopOpacity={pad ? 0.17 : 0.09} />
          <stop offset="100%" stopColor="#8c48ff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="pad-key" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#41404b" />
          <stop offset="100%" stopColor="#24232c" />
        </linearGradient>
        <radialGradient id="pad-stick" cx="35%" cy="25%" r="80%">
          <stop offset="0%" stopColor="#484653" />
          <stop offset="100%" stopColor="#1d1c24" />
        </radialGradient>
      </defs>

      <g className="[&_*]:transition-[fill,stroke,opacity] [&_*]:duration-100">
        {[
          { i: 6, x: 92, label: shoulderLabels[0] },
          { i: 7, x: 318, label: shoulderLabels[1] },
        ].map((t) => (
          <g key={t.i}>
            <text x={t.x + 55} y="-2" textAnchor="middle" fontSize="10" fontWeight="600" fill="#a8a3b5">{t.label}</text>
            <rect x={t.x} y="6" width="110" height="12" rx="6" fill="#24222e" stroke="#4e495d" />
            <rect x={t.x} y="6" width={110 * v(t.i)} height="12" rx="6" fill={ACTIVE} />
          </g>
        ))}

        <path
          d="M86 56 q4-26 42-26 h40 q36 0 40 26"
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          stroke={stroke(on(4))}
        />
        <path
          d="M312 56 q4-26 40-26 h40 q38 0 42 26"
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          stroke={stroke(on(5))}
        />

        <path
          d="M128 56 h264 q82 0 106 112 l14 112 q10 84 -56 84 q-42 0 -76 -62 l-36 -58 h-168 l-36 58 q-34 62 -76 62 q-66 0 -56 -84 l14 -112 q24 -112 106 -112 z"
          fill="url(#pad-body)"
          stroke={pad ? "#9d6aff" : "#696474"}
          strokeWidth="2"
          style={{ filter: pad ? "drop-shadow(0 0 9px rgb(145 82 255 / 0.25))" : "drop-shadow(0 12px 12px rgb(0 0 0 / 0.5))" }}
        />
        <path d="M128 56 h264 q82 0 106 112 l14 112 q10 84 -56 84 q-42 0 -76 -62 l-36 -58 h-168 l-36 58 q-34 62 -76 62 q-66 0 -56 -84 l14 -112 q24 -112 106 -112 z" fill="url(#pad-light)" pointerEvents="none" />
        <path d="M45 169 Q65 66 132 66 H388 Q455 66 475 169" fill="none" stroke="#c1a5ef" strokeOpacity=".12" strokeWidth="2" strokeLinecap="round" />
        <text x="147" y="48" textAnchor="middle" fontSize="10" fontWeight="600" fill={on(4) ? ACTIVE : "#a8a3b5"}>{shoulderLabels[2]}</text>
        <text x="373" y="48" textAnchor="middle" fontSize="10" fontWeight="600" fill={on(5) ? ACTIVE : "#a8a3b5"}>{shoulderLabels[3]}</text>

        {dpad.map((d) => (
          <rect
            key={d.i}
            x={d.x}
            y={d.y}
            width="22"
            height="22"
            rx="4"
            fill={on(d.i) ? ACTIVE : "url(#pad-key)"}
          />
        ))}
        <rect x="118" y="132" width="22" height="22" fill="#2c2a34" />

        <rect
          x="214"
          y="122"
          width="24"
          height="10"
          rx="5"
          fill={on(8) ? ACTIVE : "#45414e"}
        />
        <rect
          x="282"
          y="122"
          width="24"
          height="10"
          rx="5"
          fill={on(9) ? ACTIVE : "#45414e"}
        />
        <circle
          cx="260"
          cy="168"
          r="12"
          fill={on(16) ? ACTIVE : "#1a1823"}
          stroke={stroke(on(16))}
          strokeWidth="2"
        />
        <circle cx="260" cy="168" r="4" fill={pad ? "#a975ff" : "#6a6577"} style={{ filter: pad ? "drop-shadow(0 0 4px #a975ff)" : undefined }} />

        {face.map((b) => (
          <g key={b.i}>
            <circle cx={b.cx} cy={b.cy} r="15" fill={on(b.i) ? ACTIVE : "url(#pad-key)"} stroke={on(b.i) ? "#c6a2ff" : "#56515f"} strokeWidth="1.1" />
            <text
              x={b.cx}
              y={b.cy + 5}
              textAnchor="middle"
              fontSize="14"
              fontWeight="700"
              fill={on(b.i) ? "var(--color-primary-foreground)" : "#d5d1df"}
            >
              {b.label}
            </text>
          </g>
        ))}

        {[
          { press: 10, x: 0, y: 1, cx: 196 },
          { press: 11, x: 2, y: 3, cx: 324 },
        ].map((s) => (
          <g key={s.press}>
            <circle
              cx={s.cx}
              cy="226"
              r="34"
              fill="#0e0d15"
              stroke={IDLE}
              strokeWidth="2"
            />
            <circle cx={s.cx} cy="226" r="27" fill="none" stroke="#3e394a" strokeWidth="1" strokeDasharray="2 5" />
            <circle
              cx={s.cx + axis(s.x)}
              cy={226 + axis(s.y)}
              r="20"
              fill={on(s.press) ? ACTIVE : "url(#pad-stick)"}
              stroke={Math.abs(axis(s.x)) + Math.abs(axis(s.y)) > 1 ? ACTIVE : IDLE}
              strokeWidth="2"
            />
          </g>
        ))}
      </g>
    </svg>
  );
}
