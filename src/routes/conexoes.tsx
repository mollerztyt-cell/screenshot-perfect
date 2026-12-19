import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/conexoes")({
  component: ConexoesPage,
  head: () =>
    pageHead("Conexões", "Conecte Steam, Epic Games, Xbox e outras lojas à sua biblioteca Vyron."),
});

import Image from "@/components/arena/image";
import { StoreNode, type StoreNodeData } from "@/components/arena/connections/store-node";

const W = 1160;
const H = 860;
const CX = W / 2;
const CY = H / 2;

const nodes: StoreNodeData[] = [
  { id: "steam", name: "Steam", x: CX - 228, y: CY - 262, label: "top", glow: "27 140 230" },
  { id: "epic", name: "Epic Games", x: CX + 228, y: CY - 262, label: "top", glow: "150 150 160" },
  { id: "xbox", name: "Xbox", x: CX - 455, y: CY, label: "bottom", glow: "40 190 70" },
  { id: "ea", name: "EA App", x: CX + 455, y: CY, label: "bottom", glow: "240 60 75" },
  {
    id: "battle",
    name: "Battle.net",
    x: CX - 228,
    y: CY + 262,
    label: "bottom",
    glow: "40 160 255",
  },
  {
    id: "ubisoft",
    name: "Ubisoft Connect",
    x: CX + 228,
    y: CY + 262,
    label: "bottom",
    glow: "50 100 255",
  },
];

function segment(x: number, y: number) {
  const dx = x - CX;
  const dy = y - CY;
  const len = Math.hypot(dx, dy);
  const start = 95;
  const end = len - 70;
  return {
    x1: CX + (dx / len) * start,
    y1: CY + (dy / len) * start,
    x2: CX + (dx / len) * end,
    y2: CY + (dy / len) * end,
  };
}

function ConexoesPage() {
  return (
    <div className="flex min-h-full flex-col px-6 pt-6 pb-6 lg:px-7">
      <h1 className="text-3xl font-bold tracking-tight">Conexões</h1>

      <style>
        {nodes
          .map(
            (n) =>
              `.connections-stage:has(li[data-node="${n.id}"]:hover, li[data-node="${n.id}"]:focus-within) g[data-link="${n.id}"]{opacity:1}` +
              `.connections-stage:has(li[data-node="${n.id}"]:hover, li[data-node="${n.id}"]:focus-within){--core:${n.glow}}` +
              `.connections-stage:has(li[data-node="${n.id}"]:hover, li[data-node="${n.id}"]:focus-within) g[data-link="${n.id}"] .conn-beam,` +
              `.connections-stage:has(li[data-node="${n.id}"]:hover, li[data-node="${n.id}"]:focus-within) g[data-link="${n.id}"] .conn-halo{stroke-dashoffset:0;opacity:1}` +
              `.connections-stage:has(li[data-node="${n.id}"]:hover, li[data-node="${n.id}"]:focus-within) g[data-link="${n.id}"] .conn-halo{opacity:.28}` +
              `.connections-stage:has(li[data-node="${n.id}"]:hover, li[data-node="${n.id}"]:focus-within) g[data-link="${n.id}"] .conn-base,` +
              `.connections-stage:has(li[data-node="${n.id}"]:hover, li[data-node="${n.id}"]:focus-within) g[data-link="${n.id}"] .connection-pulse{visibility:hidden}`,
          )
          .join("")}
      </style>

      <div className="connections-layout flex flex-1 items-center justify-center">
        <div
          className="connections-stage relative"
          style={{
            width: `min(100%, calc((100dvh - 132px) * ${W / H}))`,
            aspectRatio: `${W} / ${H}`,
          }}
        >
          <svg viewBox={`0 0 ${W} ${H}`} className="connections-orbit absolute inset-0 size-full" aria-hidden="true">
            <defs>
              <radialGradient id="core-glow">
                <stop offset="0%" stopColor="oklch(0.55 0.25 300)" stopOpacity="0.45" />
                <stop offset="100%" stopColor="oklch(0.55 0.25 300)" stopOpacity="0" />
              </radialGradient>
            </defs>
            <ellipse
              cx={CX}
              cy={CY}
              rx={455}
              ry={302}
              fill="none"
              stroke="rgb(168 122 255 / 0.15)"
              strokeWidth={1.2}
            />
            {[0, 1, 2].map((i) => (
              <ellipse
                key={i}
                cx={CX}
                cy={CY}
                rx={455}
                ry={302}
                fill="none"
                stroke="rgb(176 130 255 / 0.8)"
                strokeWidth={3}
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray="0.55 99.45"
                className="orbit-particle"
                style={{ animationDelay: `${-i * 7.3}s` }}
              />
            ))}
            <circle cx={CX} cy={CY} r={190} fill="url(#core-glow)" className="core-glow" />
            <circle cx={CX} cy={CY} r={150} className="core-tint" />
            {nodes.map((n, i) => {
              const s = segment(n.x, n.y);
              const color = `rgb(${n.glow})`;
              return (
                <g key={n.id} data-link={n.id} className="conn-link">
                  <line
                    {...s}
                    className="conn-base"
                    stroke="oklch(1 0 0 / 0.22)"
                    strokeWidth={1.6}
                    strokeDasharray="1.5 7"
                    strokeLinecap="round"
                  />
                  <line
                    {...s}
                    className="connection-pulse"
                    style={{ animationDelay: `${-i * 0.65}s` }}
                    stroke={color}
                    strokeWidth={2.8}
                    strokeLinecap="round"
                    pathLength={100}
                    strokeDasharray="8 92"
                  />
                  <line
                    {...s}
                    className="conn-halo"
                    stroke={color}
                    strokeWidth={10}
                    strokeLinecap="round"
                    pathLength={100}
                    strokeDasharray="100 100"
                  />
                  <line
                    {...s}
                    className="conn-beam"
                    style={{ color }}
                    stroke={color}
                    strokeWidth={2.4}
                    strokeLinecap="round"
                    pathLength={100}
                    strokeDasharray="100 100"
                  />
                </g>
              );
            })}
          </svg>

          <div
            className="connections-center absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
            style={{ left: "50%", top: "50%", gap: "calc(var(--u) * 8)" }}
          >
            <Image
              src="/images/vyron-logo.png"
              alt="Vyron"
              width={200}
              height={150}
              priority
              className="core-logo h-auto mix-blend-screen"
              style={{
                width: "calc(var(--u) * 200)",
                maskImage: "radial-gradient(ellipse 50% 50% at center, #000 62%, transparent 100%)",
                WebkitMaskImage:
                  "radial-gradient(ellipse 50% 50% at center, #000 62%, transparent 100%)",
              }}
            />
            <p
              className="text-muted-foreground whitespace-nowrap"
              style={{ fontSize: "max(12px, calc(var(--u) * 14))" }}
            >
              Suas lojas num lugar só
            </p>
          </div>

          <ul className="connections-nodes" aria-label="Lojas conectáveis">
            {nodes.map((n) => (
              <li
                key={n.id}
                data-node={n.id}
                className="store-li absolute"
                style={{ left: `${(n.x / W) * 100}%`, top: `${(n.y / H) * 100}%` }}
              >
                <StoreNode node={n} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
