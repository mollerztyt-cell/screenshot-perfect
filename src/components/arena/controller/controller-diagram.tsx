import { cn } from "@/lib/utils";
import type { PadKind, PadState } from "./use-gamepads";

const faceLabels: Record<PadKind, [string, string, string, string]> = {
  xbox: ["A", "B", "X", "Y"],
  playstation: ["✕", "○", "□", "△"],
  nintendo: ["B", "A", "Y", "X"],
  generic: ["A", "B", "X", "Y"],
};

const IDLE = "oklch(1 0 0 / 0.16)";
const ACTIVE = "var(--color-primary)";

type Props = { pad: PadState | undefined; className?: string };

export function ControllerDiagram({ pad, className }: Props) {
  const v = (i: number) => pad?.values[i] ?? 0;
  const on = (i: number) => v(i) > 0.5;
  const stroke = (active: boolean) => (active ? ACTIVE : IDLE);
  const fill = (active: boolean) => (active ? ACTIVE : "transparent");
  const axis = (i: number) => (pad?.axes[i] ?? 0) * 13;
  const labels = faceLabels[pad?.kind ?? "generic"];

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
      viewBox="0 0 520 380"
      className={cn("w-full", className)}
      role="img"
      aria-label={pad ? `Diagrama do ${pad.id}` : "Diagrama do controle"}
    >
      <defs>
        <linearGradient id="pad-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="oklch(0.22 0.014 290)" />
          <stop offset="1" stopColor="oklch(0.12 0.008 290)" />
        </linearGradient>
      </defs>

      <g className="[&_*]:transition-[fill,stroke,opacity] [&_*]:duration-100">
        {[
          { i: 6, x: 92 },
          { i: 7, x: 318 },
        ].map((t) => (
          <g key={t.i}>
            <rect x={t.x} y="6" width="110" height="12" rx="6" fill="oklch(1 0 0 / 0.06)" />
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
          stroke={pad ? "oklch(0.6 0.25 295 / 0.55)" : IDLE}
          strokeWidth="2"
        />

        {dpad.map((d) => (
          <rect
            key={d.i}
            x={d.x}
            y={d.y}
            width="22"
            height="22"
            rx="4"
            fill={on(d.i) ? ACTIVE : "oklch(1 0 0 / 0.08)"}
          />
        ))}
        <rect x="118" y="132" width="22" height="22" fill="oklch(1 0 0 / 0.08)" />

        <rect
          x="214"
          y="122"
          width="24"
          height="10"
          rx="5"
          fill={on(8) ? ACTIVE : "oklch(1 0 0 / 0.1)"}
        />
        <rect
          x="282"
          y="122"
          width="24"
          height="10"
          rx="5"
          fill={on(9) ? ACTIVE : "oklch(1 0 0 / 0.1)"}
        />
        <circle
          cx="260"
          cy="168"
          r="12"
          fill={fill(on(16))}
          stroke={stroke(on(16))}
          strokeWidth="2"
        />

        {face.map((b) => (
          <g key={b.i}>
            <circle cx={b.cx} cy={b.cy} r="15" fill={on(b.i) ? ACTIVE : "oklch(1 0 0 / 0.08)"} />
            <text
              x={b.cx}
              y={b.cy + 5}
              textAnchor="middle"
              fontSize="14"
              fontWeight="700"
              fill={on(b.i) ? "var(--color-primary-foreground)" : "oklch(1 0 0 / 0.5)"}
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
              fill="oklch(0 0 0 / 0.35)"
              stroke={IDLE}
              strokeWidth="2"
            />
            <circle
              cx={s.cx + axis(s.x)}
              cy={226 + axis(s.y)}
              r="20"
              fill={on(s.press) ? ACTIVE : "oklch(0.26 0.014 290)"}
              stroke={Math.abs(axis(s.x)) + Math.abs(axis(s.y)) > 1 ? ACTIVE : IDLE}
              strokeWidth="2"
            />
          </g>
        ))}
      </g>
    </svg>
  );
}
