import { cn } from "@/lib/utils";
import type { PadKind, PadState } from "./use-gamepads";

const faceLabels: Record<PadKind, [string, string, string, string]> = {
  xbox: ["A", "B", "X", "Y"],
  playstation: ["✕", "○", "□", "△"],
  nintendo: ["B", "A", "Y", "X"],
  generic: ["A", "B", "X", "Y"],
};

const IDLE = "#6b637a";
const ACTIVE = "var(--color-primary)";
const SHELL = "M128 56 h264 q82 0 106 112 l14 112 q10 84 -56 84 q-42 0 -76 -62 l-36 -58 h-168 l-36 58 q-34 62 -76 62 q-66 0 -56 -84 l14 -112 q24 -112 106 -112 z";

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
      className={cn("pad-controller-diagram w-full", className)}
      role="img"
      aria-label={pad ? `Diagrama do ${pad.id}` : "Diagrama do controle"}
    >
      <defs>
        <linearGradient id="pad-body" x1="0%" y1="0%" x2="18%" y2="100%">
          <stop offset="0%" stopColor="#474151" />
          <stop offset="14%" stopColor="#302d3b" />
          <stop offset="44%" stopColor="#1a1923" />
          <stop offset="78%" stopColor="#111018" />
          <stop offset="100%" stopColor="#282333" />
        </linearGradient>
        <radialGradient id="pad-light" cx="50%" cy="5%" r="90%">
          <stop offset="0%" stopColor="#a778f5" stopOpacity={pad ? 0.17 : 0.09} />
          <stop offset="100%" stopColor="#8c48ff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="pad-key" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#65606f" />
          <stop offset="28%" stopColor="#3a3744" />
          <stop offset="100%" stopColor="#1e1c27" />
        </linearGradient>
        <radialGradient id="pad-stick" cx="35%" cy="25%" r="80%">
          <stop offset="0%" stopColor="#686272" />
          <stop offset="64%" stopColor="#34313e" />
          <stop offset="100%" stopColor="#17151f" />
        </radialGradient>
        <linearGradient id="pad-edge" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#8a829a" />
          <stop offset="40%" stopColor="#514b60" />
          <stop offset="100%" stopColor="#746981" />
        </linearGradient>
        <radialGradient id="pad-grip" cx="45%" cy="22%" r="80%">
          <stop offset="0%" stopColor="#5b4d73" stopOpacity=".26" />
          <stop offset="100%" stopColor="#14111c" stopOpacity=".52" />
        </radialGradient>
        <pattern id="pad-grip-texture" width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="2.5" cy="2.5" r=".65" fill="#baabd0" opacity=".1" />
        </pattern>
      </defs>

      <g className="[&_*]:transition-[fill,stroke,opacity] [&_*]:duration-100">
        {[
          { i: 6, x: 92, label: shoulderLabels[0] },
          { i: 7, x: 318, label: shoulderLabels[1] },
        ].map((t) => (
          <g key={t.i}>
            <text x={t.x + 55} y="-2" textAnchor="middle" fontSize="10" fontWeight="600" fill="#a8a3b5">{t.label}</text>
            <rect x={t.x} y="6" width="110" height="12" rx="6" fill="#24222e" stroke="#4e495d" />
            <rect x={t.x} y="6" width={110 * v(t.i)} height="12" rx="6" fill={ACTIVE} data-pad-lit={v(t.i) > 0.02 ? "true" : "false"} />
          </g>
        ))}

        <path
          d="M86 56 q4-26 42-26 h40 q36 0 40 26"
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          stroke={stroke(on(4))}
          data-pad-lit={on(4) ? "true" : "false"}
        />
        <path
          d="M312 56 q4-26 40-26 h40 q38 0 42 26"
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          stroke={stroke(on(5))}
          data-pad-lit={on(5) ? "true" : "false"}
        />

        {!pad && <path d={SHELL} className="pad-shell-glow" fill="none" stroke="#a26aff" strokeWidth="6" aria-hidden="true" />}
        <path
          d={SHELL}
          fill="url(#pad-body)"
          stroke={pad ? "#9d6aff" : "url(#pad-edge)"}
          strokeWidth="2"
          style={{ filter: pad ? "drop-shadow(0 0 9px rgb(145 82 255 / 0.25))" : "drop-shadow(0 12px 12px rgb(0 0 0 / 0.5))" }}
        />
        <path d={SHELL} fill="url(#pad-light)" pointerEvents="none" />
        <path d="M45 169 Q65 66 132 66 H388 Q455 66 475 169" fill="none" stroke="#d3b9f7" strokeOpacity=".2" strokeWidth="2" strokeLinecap="round" />
        {["M29 181 Q42 145 69 171 Q89 195 100 238 L112 263 Q81 323 59 339 Q27 354 18 322 Q12 285 29 181 Z", "M491 181 Q478 145 451 171 Q431 195 420 238 L408 263 Q439 323 461 339 Q493 354 502 322 Q508 285 491 181 Z"].map((grip, i) => (
          <g key={i} pointerEvents="none">
            <path d={grip} fill="url(#pad-grip)" stroke="#65596f" strokeOpacity=".24" />
            <path d={grip} fill="url(#pad-grip-texture)" />
          </g>
        ))}
        <path d="M130 70 H390" fill="none" stroke="#d5c1ec" strokeOpacity=".08" strokeWidth="1.3" strokeLinecap="round" />
        <text x="147" y="48" textAnchor="middle" fontSize="10" fontWeight="600" fill={on(4) ? ACTIVE : "#a8a3b5"}>{shoulderLabels[2]}</text>
        <text x="373" y="48" textAnchor="middle" fontSize="10" fontWeight="600" fill={on(5) ? ACTIVE : "#a8a3b5"}>{shoulderLabels[3]}</text>

        <path d="M118 109 h22 v20 h20 v28 h-20 v20 h-22 v-20 h-20 v-28 h20 z" fill="#14121c" stroke="#4d475a" strokeWidth="1.5" strokeLinejoin="round" />
        {dpad.map((d) => (
          <rect
            key={d.i}
            x={d.x}
            y={d.y}
            width="22"
            height="22"
            rx="4"
            fill={on(d.i) ? ACTIVE : "url(#pad-key)"}
            data-pad-lit={on(d.i) ? "true" : "false"}
            stroke={on(d.i) ? "#b995ff" : "#4e4859"}
            strokeWidth=".65"
          />
        ))}
        <rect x="118" y="132" width="22" height="22" fill="url(#pad-key)" />

        <rect
          x="214"
          y="122"
          width="24"
          height="10"
          rx="5"
          fill={on(8) ? ACTIVE : "#565062"}
          data-pad-lit={on(8) ? "true" : "false"}
        />
        <rect
          x="282"
          y="122"
          width="24"
          height="10"
          rx="5"
          fill={on(9) ? ACTIVE : "#565062"}
          data-pad-lit={on(9) ? "true" : "false"}
        />
        <circle
          cx="260"
          cy="168"
          r="12"
          fill={on(16) ? ACTIVE : "#1a1823"}
          data-pad-lit={on(16) ? "true" : "false"}
          stroke={stroke(on(16))}
          strokeWidth="2"
        />
        <circle cx="260" cy="168" r="4" fill={pad ? "#a975ff" : "#6a6577"} style={{ filter: pad ? "drop-shadow(0 0 4px #a975ff)" : undefined }} />

        {face.map((b) => (
          <g key={b.i}>
            <circle cx={b.cx} cy={b.cy + 1.5} r="17.4" fill="#100e17" stroke="#514858" strokeOpacity=".75" />
            <circle cx={b.cx} cy={b.cy} r="15" data-pad-lit={on(b.i) ? "true" : "false"} fill={on(b.i) ? ACTIVE : "url(#pad-key)"} stroke={on(b.i) ? "#c6a2ff" : "#71677c"} strokeWidth="1.1" />
            <path d={`M${b.cx - 10} ${b.cy - 6} Q${b.cx} ${b.cy - 16} ${b.cx + 10} ${b.cy - 6}`} fill="none" stroke="#e3d3fa" strokeOpacity={on(b.i) ? ".35" : ".18"} strokeWidth="1" strokeLinecap="round" />
            <text
              x={b.cx}
              y={b.cy + 5}
              textAnchor="middle"
              fontSize="14"
              fontWeight="700"
              fill={on(b.i) ? "var(--color-primary-foreground)" : "#e8e0ed"}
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
            <circle cx={s.cx} cy="226" r="29" fill="none" stroke="#756981" strokeOpacity=".5" strokeWidth="1.1" />
            <circle cx={s.cx} cy="226" r="26" fill="none" stroke="#3e394a" strokeWidth="1" strokeDasharray="2 5" />
            <circle cx={s.cx + axis(s.x)} cy={228 + axis(s.y)} r="22" fill="#0c0b12" stroke="#514859" strokeWidth="1.2" />
            <circle
              cx={s.cx + axis(s.x)}
              cy={226 + axis(s.y)}
              r="20"
              fill={on(s.press) ? ACTIVE : "url(#pad-stick)"}
              data-pad-lit={on(s.press) || Math.abs(axis(s.x)) + Math.abs(axis(s.y)) > 1 ? "true" : "false"}
              stroke={Math.abs(axis(s.x)) + Math.abs(axis(s.y)) > 1 ? ACTIVE : IDLE}
              strokeWidth="2"
            />
            <circle cx={s.cx + axis(s.x)} cy={226 + axis(s.y)} r="16.5" fill="none" stroke={on(s.press) ? "#e0caff" : "#9b90ab"} strokeOpacity=".39" strokeWidth="1.4" strokeDasharray="1.1 2.2" />
            <circle cx={s.cx + axis(s.x)} cy={226 + axis(s.y)} r="12.5" fill="none" stroke="#d8c4ee" strokeOpacity=".1" />
          </g>
        ))}
      </g>
    </svg>
  );
}
