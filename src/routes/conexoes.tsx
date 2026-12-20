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
const CORE_COLOR = [154, 72, 255] as const;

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
  const orbitRef = useRef<SVGSVGElement>(null);
  const active = nodes.find((node) => node.id === (hovered ?? focused));
  const targetColor = useRef<number[]>([...CORE_COLOR]);

  useEffect(() => {
    targetColor.current = active ? active.glow.split(" ").map(Number) : [...CORE_COLOR];
  }, [active]);

  // Drive the small SVG effects directly rather than relying on CSS dash animations.
  useEffect(() => {
    const svg = orbitRef.current;
    if (!svg) return;

    const orbitParticles = Array.from(svg.querySelectorAll<SVGGElement>("[data-orbit-particle]"));
    const signals = Array.from(svg.querySelectorAll<SVGGElement>("[data-signal]"));
    const glow = svg.querySelector<SVGCircleElement>("[data-core-glow]");
    const glowStops = Array.from(svg.querySelectorAll<SVGStopElement>("[data-glow-stop]"));
    const trails = orbitParticles.map((particle) => Array.from(particle.querySelectorAll<SVGCircleElement>("[data-orbit-trail]")));
    const logo = svg.parentElement?.querySelector<HTMLElement>(".core-logo");
    const currentColor: number[] = [...CORE_COLOR];
    let frame = 0;
    const start = performance.now();
    let lastFrame = start;

    const tick = (now: number) => {
      const elapsed = now - start;
      const dt = Math.min(64, Math.max(0, now - lastFrame));
      lastFrame = now;
      const mix = 1 - Math.exp(-dt / 145);
      for (let channel = 0; channel < 3; channel++) {
        const current = currentColor[channel];
        const target = targetColor.current[channel];
        if (current !== undefined && target !== undefined) {
          currentColor[channel] = current + (target - current) * mix;
        }
      }
      const color = `rgb(${currentColor.map(Math.round).join(" ")})`;
      glowStops.forEach((stop) => stop.setAttribute("stop-color", color));
      orbitParticles.forEach((particle, i) => {
        const angle = (elapsed / 19000 + i / orbitParticles.length) * Math.PI * 2;
        const x = 455 * Math.cos(angle);
        const y = 302 * Math.sin(angle);
        particle.setAttribute("transform", `translate(${CX + x} ${CY + y})`);
        trails[i]?.forEach((trail, j) => {
          const behind = angle - 0.032 * (j + 1);
          trail.setAttribute("cx", String(455 * Math.cos(behind) - x));
          trail.setAttribute("cy", String(302 * Math.sin(behind) - y));
        });
      });
      signals.forEach((signal, i) => {
        const phase = ((elapsed + i * 510) % 2800) / 2800;
        const node = nodes[i];
        if (!node) return;
        const link = segment(node.x, node.y);
        const dx = link.x2 - link.x1;
        const dy = link.y2 - link.y1;
        const opacity = Math.min(1, phase * 9, (1 - phase) * 9);
        signal.setAttribute("transform", `translate(${link.x1 + dx * phase} ${link.y1 + dy * phase}) rotate(${Math.atan2(dy, dx) * 180 / Math.PI})`);
        signal.setAttribute("opacity", String(opacity));
      });
      const breath = (1 + Math.sin(elapsed / 5400 * Math.PI * 2)) / 2;
      glow?.setAttribute("opacity", String(0.42 + 0.18 * breath));
      if (logo) logo.style.opacity = String(1);
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <div className="flex min-h-full flex-col px-6 pt-6 pb-6 lg:px-7">
      <h1 className="text-3xl font-bold tracking-tight">Conexões</h1>

      <div className="connections-layout flex flex-1 items-center justify-center">
        <div
          className="connections-stage relative"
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
                <stop data-glow-stop offset="0%" stopColor="#9a48ff" stopOpacity="0.75" />
                <stop data-glow-stop offset="100%" stopColor="#9a48ff" stopOpacity="0" />
              </radialGradient>
              {nodes.map((node) => (
                <linearGradient key={node.id} id={`signal-tail-${node.id}`} gradientUnits="userSpaceOnUse" x1={-32} y1={0} x2={0} y2={0}>
                  <stop offset="0%" stopColor={`rgb(${node.glow})`} stopOpacity="0" />
                  <stop offset="100%" stopColor={`rgb(${node.glow})`} stopOpacity="0.78" />
                </linearGradient>
              ))}
            </defs>
            <ellipse
              cx={CX}
              cy={CY}
              rx={455}
              ry={302}
              fill="none"
              stroke="rgb(168 122 255 / 0.16)"
              strokeWidth={1}
            />
            {[0, 1].map((i) => (
              <g
                key={i}
                data-orbit-particle={i}
                transform={`translate(${CX + 455 * Math.cos(i * Math.PI * 2 / 3)} ${CY + 302 * Math.sin(i * Math.PI * 2 / 3)})`}
              >
                <circle data-orbit-trail r={2.5} fill="#c7a0ff" opacity={0.35} />
                <circle data-orbit-trail r={1.9} fill="#b98cff" opacity={0.23} />
                <circle data-orbit-trail r={1.3} fill="#a66fff" opacity={0.13} />
                <circle r={11} fill="#a66fff" opacity={0.14} />
                <circle r={6} fill="#bd8cff" opacity={0.45} />
                <circle r={3.8} fill="#e1caff" />
              </g>
            ))}
            <circle cx={CX} cy={CY} r={220} fill="url(#core-glow)" data-core-glow opacity={0.85} />
            {nodes.map((n, i) => {
              const s = segment(n.x, n.y);
              const color = `rgb(${n.glow})`;
              const highlighted = active?.id === n.id;
              return (
                <g
                  key={n.id}
                  data-link={n.id}
                  data-active={highlighted ? "true" : "false"}
                  style={{ opacity: active && !highlighted ? 0.43 : 1, transition: "opacity 260ms ease" }}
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
                    style={{ opacity: highlighted ? 0.27 : 0, transition: "opacity 250ms ease", filter: "blur(3px)" }}
                  />
                  <line
                    {...s}
                    stroke={color}
                    strokeWidth={3}
                    strokeLinecap="round"
                    style={{ opacity: highlighted ? 1 : 0, transition: "opacity 250ms ease", filter: `drop-shadow(0 0 4px ${color})` }}
                  />
                  <g data-signal={i} transform={`translate(${s.x1} ${s.y1})`} opacity={0}>
                      <line x1={-32} x2={0} y1={0} y2={0} stroke={`url(#signal-tail-${n.id})`} strokeWidth={3} strokeLinecap="round" />
                      <circle r={8} fill={color} opacity={0.25} />
                      <circle r={4} fill={color} />
                      <circle r={1.6} fill="white" opacity={0.9} />
                  </g>
                </g>
              );
            })}
          </svg>

          <div
            className="connections-center absolute isolate flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
            style={{ left: "50%", top: "50%", gap: "calc(var(--u) * 8)" }}
          >
            <style>{`@keyframes vyron-aura-breathe { 0%,100% { transform: translate(-50%,-50%) scale(.88); opacity:.48; } 50% { transform: translate(-50%,-50%) scale(1.16); opacity:.88; } } @keyframes vyron-aura-orbit { to { transform: translate(-50%,-50%) rotate(360deg); } } .vyron-v-aura { animation: vyron-aura-breathe 9s ease-in-out infinite; } .vyron-v-orbit { animation: vyron-aura-orbit 25s linear infinite; }`}</style>
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
              <div className="vyron-v-aura absolute left-1/2 top-[43%] aspect-square rounded-full" style={{width:"calc(var(--u) * 290)",background:"radial-gradient(circle, rgb(var(--core) / .25), rgb(var(--core) / .08) 40%, transparent 70%)",filter:"blur(12px)"}} />
              <div className="vyron-v-orbit absolute left-1/2 top-[43%] aspect-square rounded-full" style={{width:"calc(var(--u) * 235)"}}>
                {[0, 180].map((angle) => <span key={angle} className="absolute left-1/2 top-1/2 size-1 rounded-full bg-violet-300 shadow-[0_0_9px_3px_#a855f7]" style={{transform:`rotate(${angle}deg) translateX(calc(var(--u) * 112))`}} />)}
              </div>
            </div>
            <svg aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[43%] -z-[1] -translate-x-1/2 -translate-y-1/2 mix-blend-screen" style={{width:"calc(var(--u) * 220)",height:"calc(var(--u) * 220)",color:`rgb(${active?.glow ?? "154 72 255"})`,transition:"color 650ms ease"}} viewBox="0 0 220 220">
              <defs>
                <filter id="vyron-nebula-flow" x="-40%" y="-40%" width="180%" height="180%">
                  <feTurbulence type="fractalNoise" baseFrequency=".024 .036" numOctaves="4" seed="12" result="noise">
                    <animate attributeName="baseFrequency" values=".024 .036;.039 .022;.024 .036" dur="16s" repeatCount="indefinite" />
                  </feTurbulence>
                  <feDisplacementMap in="SourceGraphic" in2="noise" scale="48" xChannelSelector="R" yChannelSelector="G">
                    <animate attributeName="scale" values="35;65;35" dur="12s" repeatCount="indefinite" />
                  </feDisplacementMap>
                  <feGaussianBlur stdDeviation="1.4" />
                </filter>
                <radialGradient id="vyron-nebula-fade"><stop offset="0" stopColor="#fff" stopOpacity=".2"/><stop offset=".48" stopColor="#fff"/><stop offset="1" stopColor="#000"/></radialGradient>
                <mask id="vyron-nebula-mask"><circle cx="110" cy="110" r="103" fill="url(#vyron-nebula-fade)"/></mask>
              </defs>
              <g mask="url(#vyron-nebula-mask)" filter="url(#vyron-nebula-flow)">
                <g>
                  <animateTransform attributeName="transform" type="rotate" from="0 110 110" to="360 110 110" dur="40s" repeatCount="indefinite"/>
                  <path d="M45 112 Q65 48 110 70 T175 100 Q190 145 115 155 T45 112Z" fill="none" stroke="currentColor" strokeWidth="18" opacity=".38"/>
                  <path d="M53 85 Q100 44 140 89 T160 145 Q110 177 65 133" fill="none" stroke="currentColor" strokeWidth="5" opacity=".55"/>
                  <path d="M65 70 Q110 95 147 65 M55 130 Q100 145 155 120" fill="none" stroke="currentColor" strokeWidth="1.5" opacity=".45"/>
                </g>
              </g>
            </svg>
            <Image
              src="/images/vyron-logo-v.webp"
              alt="Vyron"
              width={200}
              height={150}
              priority
              className="core-logo relative z-[1] h-auto mix-blend-screen"
              style={{
                width: "calc(var(--u) * 230)",
                transform: "scale(1)",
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
                style={{ left: `${(n.x / W) * 100}%`, top: `${(n.y / H) * 100}%`, opacity: active && active.id !== n.id ? 0.78 : 1, transition: "opacity 300ms ease" }}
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
