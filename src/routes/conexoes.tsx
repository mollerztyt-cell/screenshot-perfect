import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/conexoes")({
  component: ConexoesPage,
  // ?comfort=1 força o Comfort pra testar as telas das plataformas;
  // ?plataforma=steam|epic|xbox|ea|battle|ubisoft já abre naquela tela.
  validateSearch: (
    search: Record<string, unknown>,
  ): { comfort?: 1; plataforma?: string } => {
    // Só ids reais: sem o hasOwn, "constructor"/"__proto__"/"toString"
    // passavam pelo lookup em `platforms` e abriam uma tela quebrada.
    const plataforma =
      typeof search["plataforma"] === "string"
        ? search["plataforma"].trim().toLowerCase()
        : undefined;
    return {
      ...(search["comfort"] === 1 || search["comfort"] === "1"
        ? { comfort: 1 as const }
        : {}),
      ...(plataforma && Object.hasOwn(platforms, plataforma) ? { plataforma } : {}),
    };
  },
  head: () =>
    pageHead("Conexões", "Conecte Steam, Epic Games, Xbox e outras lojas à sua biblioteca Vyron."),
});

import { StoreNode, type StoreNodeData } from "@/components/arena/connections/store-node";
import { PlatformScreen, platforms } from "@/components/arena/connections/platform-screen";
import { useComfort } from "@/lib/comfort";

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
  const start = 115;
  const end = len - 70;
  return {
    x1: CX + (dx / len) * start,
    y1: CY + (dy / len) * start,
    x2: CX + (dx / len) * end,
    y2: CY + (dy / len) * end,
  };
}

function ConexoesPage() {
  const { comfort, plataforma } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  // Liberado com a compra (simulada por ora) ou ?comfort=1 pra testar.
  // Hook sempre chamado: com `comfort === 1 || useComfort()` ele era
  // pulado, e tirar o ?comfort=1 sem remontar quebrava a ordem dos hooks.
  const comfortOwned = useComfort();
  const hasComfort = comfort === 1 || comfortOwned;
  const [selected, setSelected] = useState<string | null>(plataforma ?? null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const orbitRef = useRef<SVGSVGElement>(null);
  const active = nodes.find((node) => node.id === (hovered ?? focused));
  const targetColor = useRef<number[]>([...CORE_COLOR]);
  const selectedPlatform =
    selected && Object.hasOwn(platforms, selected) ? platforms[selected] : undefined;
  const showPlatform = hasComfort && selectedPlatform !== undefined;

  // A URL manda: voltar/avançar do navegador ou um link com outra
  // ?plataforma= troca a tela aberta (antes só o valor inicial contava).
  useEffect(() => {
    setSelected(plataforma ?? null);
  }, [plataforma]);

  const openPlatform = (id: string) => {
    if (!Object.hasOwn(platforms, id)) return;
    // O nó desmonta ao abrir a plataforma e o mouseleave/blur pode não
    // disparar; sem limpar, ele voltava destacado sem o mouse em cima.
    setHovered(null);
    setFocused(null);
    setSelected(id);
    // Grava na URL pra refresh/voltar do navegador baterem com a tela.
    void navigate({ search: (prev) => ({ ...prev, plataforma: id }) });
  };

  const closePlatform = () => {
    setHovered(null);
    setFocused(null);
    setSelected(null);
    void navigate({
      search: (prev) => (prev.comfort ? { comfort: prev.comfort } : {}),
      replace: true,
    });
  };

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
        signal.setAttribute("transform", `translate(${link.x2 - dx * phase} ${link.y2 - dy * phase}) rotate(${Math.atan2(-dy, -dx) * 180 / Math.PI})`);
        signal.setAttribute("opacity", String(opacity * 0.7));
      });
      const breath = (1 + Math.sin(elapsed / 5400 * Math.PI * 2)) / 2;
      glow?.setAttribute("opacity", String(0.42 + 0.18 * breath));
      if (logo) logo.style.opacity = String(1);
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // showPlatform nas deps: abrir uma plataforma desmonta o SVG e voltar
    // remonta outro; sem rodar de novo, a órbita voltava congelada.
  }, [showPlatform]);
  if (showPlatform) {
    // Sem padding: o brilho da tela da plataforma vai de ponta a ponta,
    // igual à referência (com padding ele virava um retângulo recortado).
    return <PlatformScreen platform={selectedPlatform} onBack={closePlatform} />;
  }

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
            <circle cx={CX} cy={CY} r={104} fill="none" stroke="rgb(190 150 255 / 0.65)" strokeWidth={1.5} strokeLinecap="round" strokeDasharray="22 632" pointerEvents="none">
              <animateTransform attributeName="transform" type="rotate" from={`0 ${CX} ${CY}`} to={`360 ${CX} ${CY}`} dur="9s" repeatCount="indefinite" />
            </circle>
            <ellipse
              cx={CX}
              cy={CY}
              rx={455}
              ry={302}
              fill="none"
              stroke="rgb(168 122 255 / 0.32)"
              strokeWidth={1}
            />
            {[0, 1].map((i) => (
              <g
                key={i}
                data-orbit-particle={i}
                transform={`translate(${CX + 455 * Math.cos(i * Math.PI)} ${CY + 302 * Math.sin(i * Math.PI)})`}
              >
                <circle data-orbit-trail r={2.5} fill="#c7a0ff" opacity={0.35} />
                <circle data-orbit-trail r={1.9} fill="#b98cff" opacity={0.23} />
                <circle data-orbit-trail r={1.3} fill="#a66fff" opacity={0.13} />
                <circle r={9} fill="#a66fff" opacity={0.10} />
                <circle r={5} fill="#bd8cff" opacity={0.32} />
                <circle r={3} fill="#e1caff" opacity={0.85} />
              </g>
            ))}
            {nodes.map((n, i) => {
              const s = segment(n.x, n.y);
              const color = `rgb(${n.glow})`;
              const highlighted = active?.id === n.id;
              return (
                <g
                  key={n.id}
                  data-link={n.id}
                  data-active={highlighted ? "true" : "false"}
                  style={{ opacity: active && !highlighted ? 0.85 : 1, transition: "opacity 260ms ease" }}
                >
                  <line
                    {...s}
                    stroke={color}
                    strokeWidth={1.6}
                    strokeDasharray="2 5"
                    strokeLinecap="round"
                    opacity={highlighted ? 0.2 : 0.55}
                  />
                  <line
                    {...s}
                    stroke={color}
                    strokeWidth={5}
                    strokeLinecap="round"
                    style={{ opacity: highlighted ? 0.12 : 0, transition: "opacity 250ms ease", filter: "blur(3px)" }}
                  />
                  <line
                    {...s}
                    stroke={color}
                    strokeWidth={1.6}
                    strokeLinecap="round"
                    style={{ opacity: highlighted ? 1 : 0, transition: "opacity 250ms ease", filter: `drop-shadow(0 0 2px ${color})` }}
                  />
                  <circle cx={s.x1} cy={s.y1} r={highlighted ? 3 : 2} fill={color} opacity={highlighted ? 0.95 : 0.6} />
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
            className="connections-center absolute isolate flex -translate-x-1/2 -translate-y-1/2 items-center justify-center"
            style={{left:"50%",top:"50%",width:"calc(var(--u) * 230)",height:"calc(var(--u) * 230)"}}
          >
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full border border-white/[0.07]" />
            <div className="relative flex aspect-square w-[90%] flex-col items-center justify-center rounded-full border bg-[radial-gradient(ellipse_at_35%_15%,#181720_0%,#0e0e14_45%,#08080b_85%)] shadow-[inset_0_1px_2px_#ffffff12,0_12px_35px_#0008]"
              style={{borderColor:`rgb(${active?.glow ?? "154 72 255"} / .45)`,transition:"border-color 650ms ease",gap:"calc(var(--u) * 7)"}}>
              <span className="select-none whitespace-nowrap font-bold tracking-[0.17em] text-white" style={{fontSize:"max(19px, calc(var(--u) * 35))",paddingLeft:".17em"}}>VYRON</span>
              <span className="select-none font-semibold tracking-[0.32em] text-violet-300" style={{fontSize:"max(8px, calc(var(--u) * 12))",paddingLeft:".32em"}}>COMFORT</span>
            </div>
            <p className="absolute top-full mt-3 whitespace-nowrap text-white/55" style={{fontSize:"max(11px, calc(var(--u) * 13))"}}>Suas lojas num lugar só</p>
          </div>

          <ul className="connections-nodes" aria-label="Lojas conectáveis">
            {nodes.map((n) => (
              <li
                key={n.id}
                data-node={n.id}
                data-active={active?.id === n.id ? "true" : "false"}
                className="store-li absolute"
                style={{ left: `${(n.x / W) * 100}%`, top: `${(n.y / H) * 100}%`, opacity: active && active.id !== n.id ? 0.92 : 1, transition: "opacity 300ms ease" }}
              >
                <StoreNode
                  node={n}
                  active={active?.id === n.id}
                  hasComfort={hasComfort}
                  onOpen={openPlatform}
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
