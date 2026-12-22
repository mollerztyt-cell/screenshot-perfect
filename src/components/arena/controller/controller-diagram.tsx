import { useId } from "react";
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

export type DiagramHighlight =
  | { type: "button"; index: number }
  | { type: "axis"; stick: "left" | "right"; direction: "left" | "right" | "up" | "down" };

type Props = {
  pad: PadState | undefined;
  className?: string;
  highlight?: DiagramHighlight | undefined;
  onHighlightClick?: (() => void) | undefined;
};

const HIGHLIGHT = "#2e9bff";

export function ControllerDiagram({ pad, className, highlight, onHighlightClick }: Props) {
  const kind = pad?.kind ?? "generic";
  const asymmetric = kind === "xbox" || kind === "nintendo";
  const shell = kind === "playstation" ? "M128 56 Q90 56 66 105 L20 265 Q-2 353 57 365 Q91 374 126 320 L177 245 H343 L394 320 Q429 374 463 365 Q522 353 500 265 L454 105 Q430 56 392 56 Z" : kind === "xbox" ? "M128 56 Q260 38 392 56 Q465 58 487 151 L510 281 Q526 357 466 361 Q430 362 394 302 L350 244 H170 L126 302 Q90 362 54 361 Q-6 357 10 281 L33 151 Q55 58 128 56 Z" : kind === "nintendo" ? "M128 56 H392 Q470 56 490 146 L507 282 Q516 350 462 355 Q425 355 388 296 L351 244 H169 L132 296 Q95 355 58 355 Q4 350 13 282 L30 146 Q50 56 128 56 Z" : SHELL;
  const v = (i: number) => pad?.values[i] ?? 0;
  const on = (i: number) => v(i) > 0.5;
  const stroke = (active: boolean) => (active ? ACTIVE : IDLE);
  const axis = (i: number) => (pad?.axes[i] ?? 0) * 13;
  const labels = faceLabels[pad?.kind ?? "generic"];
  const hl = (i: number) => highlight?.type === "button" && highlight.index === i;
  const hlFill = (i: number, fallback: string) => (hl(i) ? HIGHLIGHT : fallback);
  const hlClass = (i: number) => (hl(i) ? "animate-pulse" : undefined);
  const shoulderLabels = pad?.kind === "playstation" ? ["L2", "R2", "L1", "R1"] : pad?.kind === "nintendo" ? ["ZL", "ZR", "L", "R"] : ["LT", "RT", "LB", "RB"];
  // Unique per instance: the tester and the mapping wizard can render two
  // diagrams at once, and a shared clip id would clip one with the other's shell.
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const clipId = `pad-shell-clip-${uid}`;
  // Gradient ids are document-global too: two diagrams mounted at once
  // (tester + mapping wizard) would share the first one's fills.
  const grad = (name: string) => `pad-${name}-${uid}`;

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
      key={kind}
      viewBox="0 -18 520 398"
      className={cn("pad-controller-diagram w-full", pad && "rise-in", className)}
      role="img"
      aria-label={pad ? `Diagrama do ${pad.id}` : "Diagrama do controle"}
    >
      <defs>
        <linearGradient id={grad("body")} x1="0%" y1="0%" x2="18%" y2="100%">
          <stop offset="0%" stopColor={kind === "playstation" ? "#dedce5" : kind === "xbox" ? "#41454a" : kind === "nintendo" ? "#55535b" : "#474151"} />
          <stop offset="14%" stopColor={kind === "playstation" ? "#b8b5c4" : "#302d3b"} />
          <stop offset="44%" stopColor={kind === "playstation" ? "#85818f" : "#1a1923"} />
          <stop offset="78%" stopColor="#111018" />
          <stop offset="100%" stopColor={kind === "playstation" ? "#b9b5c4" : "#282333"} />
        </linearGradient>
        <radialGradient id={grad("light")} cx="50%" cy="5%" r="90%">
          <stop offset="0%" stopColor="#a778f5" stopOpacity={pad ? 0.17 : 0.09} />
          <stop offset="100%" stopColor="#8c48ff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={grad("key")} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#65606f" />
          <stop offset="28%" stopColor="#3a3744" />
          <stop offset="100%" stopColor="#1e1c27" />
        </linearGradient>
        <radialGradient id={grad("stick")} cx="35%" cy="25%" r="80%">
          <stop offset="0%" stopColor="#686272" />
          <stop offset="64%" stopColor="#34313e" />
          <stop offset="100%" stopColor="#17151f" />
        </radialGradient>
        <linearGradient id={grad("edge")} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#8a829a" />
          <stop offset="40%" stopColor="#514b60" />
          <stop offset="100%" stopColor="#746981" />
        </linearGradient>
        <radialGradient id={grad("grip")} cx="45%" cy="22%" r="80%">
          <stop offset="0%" stopColor="#5b4d73" stopOpacity=".26" />
          <stop offset="100%" stopColor="#14111c" stopOpacity=".52" />
        </radialGradient>
        <pattern id={grad("grip-texture")} width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="2.5" cy="2.5" r=".65" fill="#baabd0" opacity=".1" />
        </pattern>
        <clipPath id={clipId}>
          <path d={shell} />
        </clipPath>
      </defs>

      <g className="[&_*]:transition-[fill,stroke,opacity] [&_*]:duration-100">
        {[
          { i: 6, x: 92, label: shoulderLabels[0] },
          { i: 7, x: 318, label: shoulderLabels[1] },
        ].map((t) => (
          <g key={t.i}>
            <text x={t.x + 55} y="-2" textAnchor="middle" fontSize="10" fontWeight="600" fill="#a8a3b5">{t.label}</text>
            <rect x={t.x} y="6" width="110" height="12" rx="6" fill="#24222e" stroke="#4e495d" />
            <rect x={t.x} y="6" width={hl(t.i) ? 110 : 110 * v(t.i)} height="12" rx="6" fill={hl(t.i) ? HIGHLIGHT : ACTIVE} className={hlClass(t.i)} data-pad-lit={v(t.i) > 0.02 || hl(t.i) ? "true" : "false"} />
          </g>
        ))}

        <path
          d="M86 56 q4-26 42-26 h40 q36 0 40 26"
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          stroke={hl(4) ? HIGHLIGHT : stroke(on(4))}
          data-pad-lit={on(4) ? "true" : "false"}
        />
        <path
          d="M312 56 q4-26 40-26 h40 q38 0 42 26"
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          stroke={hl(5) ? HIGHLIGHT : stroke(on(5))}
          data-pad-lit={on(5) ? "true" : "false"}
        />

        {!pad && <path d={shell} className="pad-shell-glow" fill="none" stroke="#a26aff" strokeWidth="6" aria-hidden="true" />}
        <path
          d={shell}
          fill={`url(#${grad("body")})`}
          stroke={pad ? "#9d6aff" : `url(#${grad("edge")})`}
          strokeWidth="2"
          style={{ filter: pad ? "drop-shadow(0 0 9px rgb(145 82 255 / 0.25))" : "drop-shadow(0 12px 12px rgb(0 0 0 / 0.5))" }}
        />
        {/* Interior decoration is clipped to the shell: the grip shapes use
            fixed coordinates wider than some layouts (PlayStation especially),
            so without the clip the texture leaks past the outline. */}
        <g clipPath={`url(#${clipId})`} pointerEvents="none">
          <path d={shell} fill={`url(#${grad("light")})`} />
          <path d="M45 169 Q65 66 132 66 H388 Q455 66 475 169" fill="none" stroke="#d3b9f7" strokeOpacity=".2" strokeWidth="2" strokeLinecap="round" />
          {["M29 181 Q42 145 69 171 Q89 195 100 238 L112 263 Q81 323 59 339 Q27 354 18 322 Q12 285 29 181 Z", "M491 181 Q478 145 451 171 Q431 195 420 238 L408 263 Q439 323 461 339 Q493 354 502 322 Q508 285 491 181 Z"].map((grip, i) => (
            <g key={i}>
              <path d={grip} fill={`url(#${grad("grip")})`} stroke="#65596f" strokeOpacity=".24" />
              <path d={grip} fill={`url(#${grad("grip-texture")})`} />
            </g>
          ))}
          <path d="M130 70 H390" fill="none" stroke="#d5c1ec" strokeOpacity=".08" strokeWidth="1.3" strokeLinecap="round" />
        </g>
        {/* Redraw the outline over the clipped decoration so the contour stays crisp. */}
        <path d={shell} fill="none" stroke={pad ? "#9d6aff" : `url(#${grad("edge")})`} strokeWidth="2" pointerEvents="none" />
        <text x="147" y="48" textAnchor="middle" fontSize="10" fontWeight="600" fill={on(4) ? ACTIVE : "#a8a3b5"}>{shoulderLabels[2]}</text>
        <text x="373" y="48" textAnchor="middle" fontSize="10" fontWeight="600" fill={on(5) ? ACTIVE : "#a8a3b5"}>{shoulderLabels[3]}</text>

        {kind === "playstation" && <g><path d="M196 78 H324 L337 146 Q260 160 183 146 Z" fill="#24232d" stroke="#777283" strokeWidth="2"/><path d="M190 146 Q260 159 330 146" fill="none" stroke="#a975ff" strokeWidth="2"/></g>}
        <g transform={asymmetric ? "translate(67 84)" : undefined}>
        <path d="M118 109 h22 v20 h20 v28 h-20 v20 h-22 v-20 h-20 v-28 h20 z" fill="#14121c" stroke="#4d475a" strokeWidth="1.5" strokeLinejoin="round" />
        {dpad.map((d) => (
          <rect
            key={d.i}
            x={d.x}
            y={d.y}
            width="22"
            height="22"
            rx="4"
            fill={hlFill(d.i, on(d.i) ? ACTIVE : `url(#${grad("key")})`)}
            data-pad-lit={on(d.i) ? "true" : "false"}
            stroke={hl(d.i) ? "#bfe2ff" : on(d.i) ? "#b995ff" : "#4e4859"}
            strokeWidth=".65"
          />
        ))}
        <rect x="118" y="132" width="22" height="22" fill={`url(#${grad("key")})`} />
        </g>

        <rect
          x="214"
          y="122"
          width="24"
          height="10"
          rx="5"
          fill={hlFill(8, on(8) ? ACTIVE : "#565062")}
          data-pad-lit={on(8) ? "true" : "false"}
        />
        <rect
          x="282"
          y="122"
          width="24"
          height="10"
          rx="5"
          fill={hlFill(9, on(9) ? ACTIVE : "#565062")}
          data-pad-lit={on(9) ? "true" : "false"}
        />
        <circle
          cx="260"
          cy="168"
          r="12"
          fill={hlFill(16, on(16) ? ACTIVE : "#1a1823")}
          data-pad-lit={on(16) ? "true" : "false"}
          stroke={hl(16) ? "#bfe2ff" : stroke(on(16))}
          strokeWidth="2"
        />
        <circle cx="260" cy="168" r="4" fill={pad ? "#a975ff" : "#6a6577"} style={{ filter: pad ? "drop-shadow(0 0 4px #a975ff)" : undefined }} />

        {face.map((b) => (
          <g key={b.i}>
            <circle cx={b.cx} cy={b.cy + 1.5} r="17.4" fill="#100e17" stroke="#514858" strokeOpacity=".75" />
            <circle cx={b.cx} cy={b.cy} r="15" data-pad-lit={on(b.i) ? "true" : "false"} fill={hlFill(b.i, on(b.i) ? ACTIVE : `url(#${grad("key")})`)} stroke={hl(b.i) ? "#bfe2ff" : on(b.i) ? "#c6a2ff" : "#71677c"} className={hlClass(b.i)} strokeWidth="1.1" />
            <path d={`M${b.cx - 10} ${b.cy - 6} Q${b.cx} ${b.cy - 16} ${b.cx + 10} ${b.cy - 6}`} fill="none" stroke="#e3d3fa" strokeOpacity={on(b.i) ? ".35" : ".18"} strokeWidth="1" strokeLinecap="round" />
            <text
              x={b.cx}
              y={b.cy + 5}
              textAnchor="middle"
              fontSize="14"
              fontWeight="700"
              fill={hl(b.i) || on(b.i) ? "#ffffff" : kind === "xbox" ? ({0:"#72d77e",1:"#ff7777",2:"#79b9ff",3:"#f5d56a"} as Record<number,string>)[b.i] : "#e8e0ed"}
            >
              {b.label}
            </text>
          </g>
        ))}

        {[
          { press: 10, x: 0, y: 1, cx: 196 },
          { press: 11, x: 2, y: 3, cx: 324 },
        ].map((s) => (
          <g key={s.press} transform={asymmetric && s.press === 10 ? "translate(-67 -84)" : undefined}>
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
              fill={hlFill(s.press, on(s.press) ? ACTIVE : `url(#${grad("stick")})`)}
              data-pad-lit={on(s.press) || Math.abs(axis(s.x)) + Math.abs(axis(s.y)) > 1 ? "true" : "false"}
              stroke={Math.abs(axis(s.x)) + Math.abs(axis(s.y)) > 1 ? ACTIVE : IDLE}
              strokeWidth="2"
            />
            <circle cx={s.cx + axis(s.x)} cy={226 + axis(s.y)} r="16.5" fill="none" stroke={on(s.press) ? "#e0caff" : "#9b90ab"} strokeOpacity=".39" strokeWidth="1.4" strokeDasharray="1.1 2.2" />
            <circle cx={s.cx + axis(s.x)} cy={226 + axis(s.y)} r="12.5" fill="none" stroke="#d8c4ee" strokeOpacity=".1" />
          </g>
        ))}
        {highlight && (() => {
          const pos: Record<number, [number, number, number]> = {
            0: [392, 172, 24], 1: [422, 142, 24], 2: [362, 142, 24], 3: [392, 112, 24],
            4: [147, 42, 34], 5: [373, 42, 34], 6: [147, 12, 40], 7: [373, 12, 40],
            8: [226, 127, 22], 9: [294, 127, 22], 11: [324, 226, 40],
            12: [asymmetric ? 196 : 129, asymmetric ? 207 : 123, 22], 13: [asymmetric ? 196 : 129, asymmetric ? 247 : 163, 22], 14: [asymmetric ? 176 : 109, asymmetric ? 227 : 143, 22], 15: [asymmetric ? 216 : 149, asymmetric ? 227 : 143, 22],
            16: [260, 168, 22],
          };
          const stickPos = highlight.type === "axis"
            ? (() => { const cx = highlight.stick === "left" ? (asymmetric ? 129 : 196) : 324; const cy = highlight.stick === "left" && asymmetric ? 142 : 226; const dx = highlight.direction === "left" ? -26 : highlight.direction === "right" ? 26 : 0; const dy = highlight.direction === "up" ? -26 : highlight.direction === "down" ? 26 : 0; return [cx + dx, cy + dy, 26] as const; })()
            : null;
          const target = stickPos ?? (highlight.type === "button" ? (highlight.index === 10 ? [asymmetric ? 129 : 196, asymmetric ? 142 : 226, 40] as const : pos[highlight.index]) : null);
          if (!target) return null;
          const [cx, cy, r] = target;
          return (
            <g className="animate-pulse" onClick={onHighlightClick} style={onHighlightClick ? { cursor: "pointer" } : undefined} role={onHighlightClick ? "button" : undefined} aria-label={onHighlightClick ? "Simular botão destacado" : undefined}>
              <circle cx={cx} cy={cy} r={r} fill={HIGHLIGHT} fillOpacity="0.28" stroke={HIGHLIGHT} strokeWidth="2.5" />
              <circle cx={cx} cy={cy} r={r + 7} fill="none" stroke={HIGHLIGHT} strokeOpacity="0.45" strokeWidth="2" />
            </g>
          );
        })()}
      </g>
    </svg>
  );
}
