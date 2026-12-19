import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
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
  const [hovered, setHovered] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [motionOverride, setMotionOverride] = useState<boolean | null>(null);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const motion = motionOverride ?? !reducedMotion;
  const active = nodes.find((node) => node.id === (hovered ?? focused));
  return (
    <div className="flex min-h-full flex-col px-6 pt-6 pb-6 lg:px-7">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">Conexões</h1>
        {reducedMotion && (
          <button
            type="button"
            className="connections-motion-toggle"
            aria-pressed={motion}
            onClick={() => setMotionOverride(!motion)}
          >
            {motion ? "Reduzir animações" : "Ativar animações"}
          </button>
        )}
      </div>

      <div className="connections-layout flex flex-1 items-center justify-center">
        <div
          className="connections-stage relative"
          data-motion={motion ? "on" : "off"}
          data-highlight={active ? "on" : "off"}
          style={{
            ["--core" as string]: active?.glow ?? "150 80 255",
            width: `min(100%, calc((100dvh - 132px) * ${W / H}))`,
            aspectRatio: `${W} / ${H}`,
          }}
        >
          <svg viewBox={`0 0 ${W} ${H}`} className="connections-orbit absolute inset-0 size-full" aria-hidden="true">
            <defs>
              <radialGradient id="core-glow">
                <stop offset="0%" stopColor="oklch(0.55 0.25 300)" stopOpacity="0.65" />
                <stop offset="100%" stopColor="oklch(0.55 0.25 300)" stopOpacity="0" />
              </radialGradient>
            </defs>
            <ellipse
              cx={CX}
              cy={CY}
              rx={455}
              ry={302}
              fill="none"
              stroke="rgb(168 122 255 / 0.25)"
              strokeWidth={1.5}
            />
            {[0, 1, 2].map((i) => (
              <ellipse
                key={i}
                cx={CX}
                cy={CY}
                rx={455}
                ry={302}
                fill="none"
                stroke="rgb(200 155 255 / 0.95)"
                strokeWidth={4.5}
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray="1.15 98.85"
                className="orbit-particle"
                style={{ animationDelay: `${-i * 5.3}s` }}
              />
            ))}
            <circle cx={CX} cy={CY} r={215} fill="url(#core-glow)" className="core-glow" />
            <circle cx={CX} cy={CY} r={150} className="core-tint" />
            {nodes.map((n, i) => {
              const s = segment(n.x, n.y);
              const color = `rgb(${n.glow})`;
              return (
                <g key={n.id} data-link={n.id} data-active={active?.id === n.id ? "true" : "false"} className="conn-link">
                  <line
                    {...s}
                    className="conn-base"
                    stroke="rgb(184 157 239 / 0.34)"
                    strokeWidth={1.6}
                    strokeDasharray="1.5 7"
                    strokeLinecap="round"
                  />
                  <line
                    {...s}
                    className="connection-pulse"
                    style={{ animationDelay: `${-i * 0.65}s` }}
                    stroke={color}
                    strokeWidth={3.4}
                    strokeLinecap="round"
                    pathLength={100}
                    strokeDasharray="12 88"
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
                    strokeWidth={3}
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
                data-active={active?.id === n.id ? "true" : "false"}
                className="store-li absolute"
                style={{ left: `${(n.x / W) * 100}%`, top: `${(n.y / H) * 100}%` }}
              >
                <StoreNode
                  node={n}
                  active={active?.id === n.id}
                  onHover={(value) => setHovered((current) => value ? n.id : current === n.id ? null : current)}
                  onFocusChange={(value) => setFocused((current) => value ? n.id : current === n.id ? null : current)}
                />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
