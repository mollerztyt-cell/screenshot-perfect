import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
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
  const [motion, setMotion] = useState(true);
  const orbitRef = useRef<SVGSVGElement>(null);

  // Drive the small SVG effects directly rather than relying on CSS dash animations.
  useEffect(() => {
    const svg = orbitRef.current;
    if (!svg || !motion) return;

    const orbitParticles = Array.from(svg.querySelectorAll<SVGGElement>("[data-orbit-particle]"));
    const signals = Array.from(svg.querySelectorAll<SVGGElement>("[data-signal]"));
    const glow = svg.querySelector<SVGCircleElement>("[data-core-glow]");
    let frame = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      orbitParticles.forEach((particle, i) => {
        const angle = (elapsed / 11500 + i / orbitParticles.length) * Math.PI * 2;
        particle.setAttribute("transform", `translate(${CX + 455 * Math.cos(angle)} ${CY + 302 * Math.sin(angle)})`);
      });
      signals.forEach((signal, i) => {
        const phase = ((elapsed + i * 510) % 2800) / 2800;
        const link = segment(nodes[i].x, nodes[i].y);
        const dx = link.x2 - link.x1;
        const dy = link.y2 - link.y1;
        const opacity = Math.min(1, phase * 9, (1 - phase) * 9);
        signal.setAttribute("transform", `translate(${link.x1 + dx * phase} ${link.y1 + dy * phase}) rotate(${Math.atan2(dy, dx) * 180 / Math.PI})`);
        signal.setAttribute("opacity", String(opacity));
      });
      glow?.setAttribute("opacity", String(0.65 + 0.35 * Math.sin(elapsed / 4000 * Math.PI * 2)));
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [motion]);
  const active = nodes.find((node) => node.id === (hovered ?? focused));
  return (
    <div className="flex min-h-full flex-col px-6 pt-6 pb-6 lg:px-7">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">Conexões</h1>
        <button
          type="button"
          className="connections-motion-toggle"
          aria-pressed={motion}
          onClick={() => setMotion((enabled) => !enabled)}
        >
          {motion ? "Pausar efeitos" : "Ativar efeitos"}
        </button>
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
          <svg ref={orbitRef} viewBox={`0 0 ${W} ${H}`} className="connections-orbit absolute inset-0 size-full" aria-hidden="true" style={{ pointerEvents: "none", overflow: "visible" }}>
            <defs>
              <radialGradient id="core-glow">
                <stop offset="0%" stopColor={active ? `rgb(${active.glow})` : "#9a48ff"} stopOpacity="0.75" />
                <stop offset="100%" stopColor={active ? `rgb(${active.glow})` : "#9a48ff"} stopOpacity="0" />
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
            {motion && [0, 1, 2].map((i) => (
              <g
                key={i}
                data-orbit-particle={i}
                transform={`translate(${CX + 455 * Math.cos(i * Math.PI * 2 / 3)} ${CY + 302 * Math.sin(i * Math.PI * 2 / 3)})`}
              >
                <circle r={11} fill="#a66fff" opacity={0.14} />
                <circle r={6} fill="#bd8cff" opacity={0.45} />
                <circle r={3.8} fill="#e1caff" />
              </g>
            ))}
            <circle cx={CX} cy={CY} r={220} fill="url(#core-glow)" data-core-glow opacity={motion ? 0.85 : 0.7} />
            {nodes.map((n, i) => {
              const s = segment(n.x, n.y);
              const color = `rgb(${n.glow})`;
              const highlighted = active?.id === n.id;
              return (
                <g
                  key={n.id}
                  data-link={n.id}
                  data-active={highlighted ? "true" : "false"}
                  style={{ opacity: active && !highlighted ? 0.43 : 1, transition: motion ? "opacity 260ms ease" : "none" }}
                >
                  <line
                    {...s}
                    stroke="rgb(184 157 239 / 0.38)"
                    strokeWidth={1.6}
                    strokeDasharray="1.5 7"
                    strokeLinecap="round"
                    opacity={highlighted ? 0.15 : 1}
                  />
                  <line
                    {...s}
                    stroke={color}
                    strokeWidth={11}
                    strokeLinecap="round"
                    style={{ opacity: highlighted ? 0.27 : 0, transition: motion ? "opacity 250ms ease" : "none", filter: "blur(3px)" }}
                  />
                  <line
                    {...s}
                    stroke={color}
                    strokeWidth={3}
                    strokeLinecap="round"
                    style={{ opacity: highlighted ? 1 : 0, transition: motion ? "opacity 250ms ease" : "none", filter: `drop-shadow(0 0 4px ${color})` }}
                  />
                  {motion && (
                    <g data-signal={i} transform={`translate(${s.x1} ${s.y1})`} opacity={0}>
                      <line x1={-22} x2={0} y1={0} y2={0} stroke={color} strokeWidth={3} strokeLinecap="round" opacity={0.7} />
                      <circle r={8} fill={color} opacity={0.25} />
                      <circle r={4} fill={color} />
                      <circle r={1.6} fill="white" opacity={0.9} />
                    </g>
                  )}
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
                transform: active ? "scale(1.09)" : "scale(1)",
                filter: active ? `drop-shadow(0 0 18px rgb(${active.glow} / 0.6))` : "none",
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
                style={{ left: `${(n.x / W) * 100}%`, top: `${(n.y / H) * 100}%`, opacity: active && active.id !== n.id ? 0.69 : 1 }}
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
