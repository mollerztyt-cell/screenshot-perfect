import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/downloads")({
  component: DownloadsPage,
  head: () => pageHead("Downloads", "Acompanhe os downloads dos seus jogos no Vyron Launcher."),
});

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronUp, FolderOpen, Inbox, Pause, Play, X } from "lucide-react";
import { EmptyState } from "@/components/arena/empty-state";

const TOTAL_MB = 4198; // 4,1 GB
const START_MB = 192.6;
const COVER =
  "https://images.launchbox-app.com/r2_2621fdea-720f-4ef0-81a5-ee7cd8b03f38.png";

function fmt(n: number, digits = 1) {
  return n.toFixed(digits).replace(".", ",");
}
function fmtSize(mb: number) {
  return mb >= 1024 ? `${fmt(mb / 1024)} GB` : `${fmt(mb)} MB`;
}
function fmtEta(seconds: number) {
  if (!isFinite(seconds) || seconds <= 0) return "—";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return m > 0 ? `${m}m ${String(s).padStart(2, "0")}s` : `${s}s`;
}

function DownloadsPage() {
  const [active, setActive] = useState(true);
  const [paused, setPaused] = useState(false);
  const [downloaded, setDownloaded] = useState(START_MB);
  const [history, setHistory] = useState<number[]>(() =>
    Array.from({ length: 39 }, (_, i) => {
      const t = i / 38;
      return Math.max(0, 44 * Math.min(1, t * 6) + Math.sin(t * 9) * 7 - t * 2 + (i > 30 ? 4 : 0));
    }),
  );
  const speedRef = useRef(48);

  useEffect(() => {
    if (!active || paused) return;
    const id = setInterval(() => {
      // velocidade varia suavemente em torno de ~45 Mbps
      speedRef.current = Math.min(
        58,
        Math.max(18, speedRef.current + (Math.random() - 0.48) * 6),
      );
      const mbps = speedRef.current;
      setHistory((h) => [...h.slice(-59), mbps]);
      setDownloaded((d) => Math.min(TOTAL_MB, d + mbps / 8));
    }, 1000);
    return () => clearInterval(id);
  }, [active, paused]);

  const speed = paused ? 0 : history[history.length - 1] ?? 0;
  const pct = (downloaded / TOTAL_MB) * 100;
  const eta = speed > 0 ? ((TOTAL_MB - downloaded) * 8) / speed : Infinity;
  const stats = useMemo(() => {
    const vals = history.filter((v) => v > 0);
    return {
      avg: vals.reduce((a, b) => a + b, 0) / Math.max(1, vals.length),
      min: Math.min(...vals),
      max: Math.max(...vals),
    };
  }, [history]);

  const chart = useMemo(() => {
    const w = 1000;
    const h = 220;
    const maxY = 80;
    const pts = history.map((v, i) => [
      (i / Math.max(1, history.length - 1)) * w,
      h - (v / maxY) * (h - 16) - 4,
    ]);
    const line = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
    return { line, area: `${line} L${w},${h} L0,${h} Z`, last: pts[pts.length - 1] };
  }, [history]);

  if (!active) {
    return (
      <div className="px-6 lg:px-8">
        <h1 className="sr-only">Downloads</h1>
        <EmptyState
          icon={Inbox}
          title="Nada baixando"
          description="Escolha um jogo em Consoles ou na Loja e ele aparece aqui."
        />
      </div>
    );
  }

  return (
    <div className="flex min-h-full flex-col">
      <div className="flex flex-1 gap-0">
        <main className="min-w-0 flex-1 px-6 pt-16 lg:px-10">
          {/* Hero */}
          <div className="flex flex-wrap items-end gap-6">
            <img
              src={COVER}
              alt="Resident Evil 4"
              className="h-44 w-auto rounded-xl object-cover shadow-2xl"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold tracking-[0.2em] text-violet-300">
                PLAYSTATION 2
              </p>
              <h1 className="mt-1 text-4xl font-extrabold tracking-tight text-white lg:text-5xl">
                Resident Evil 4 (Dublado) (BR)
              </h1>
              <div className="mt-5 flex flex-wrap items-center gap-5">
                <button
                  onClick={() => setPaused((p) => !p)}
                  className="inline-flex items-center gap-2 rounded-xl bg-violet-500 px-5 py-2.5 text-sm font-bold text-white shadow-[0_0_24px_rgba(139,92,246,0.55)] transition hover:bg-violet-400"
                >
                  {paused ? <Play size={16} /> : <Pause size={16} />}
                  {paused ? "Continuar" : "Pausar"}
                </button>
                <div>
                  <p className="text-[11px] font-semibold tracking-widest text-zinc-400">
                    TERMINA EM{" "}
                    <span className="ml-1 text-xl font-extrabold tracking-normal text-white">
                      {paused ? "pausado" : fmtEta(eta)}
                    </span>
                  </p>
                  <p className="text-xs text-zinc-400">
                    {fmtSize(downloaded)} de {fmtSize(TOTAL_MB)} · {fmt(pct)}%
                  </p>
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => setActive(false)}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2 text-sm font-semibold text-zinc-200 transition hover:bg-white/5"
              >
                <X size={15} /> Cancelar
              </button>
              <button className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2 text-sm font-semibold text-zinc-200 transition hover:bg-white/5">
                <FolderOpen size={15} /> Abrir pasta
              </button>
            </div>
          </div>

          {/* Barra de progresso fina */}
          <div className="mt-10 h-[3px] w-full overflow-hidden rounded bg-white/10">
            <div
              className="h-full bg-violet-500 transition-[width] duration-1000 ease-linear"
              style={{ width: `${pct}%` }}
            />
          </div>

          {/* Velocidade */}
          <section className="mt-6 rounded-2xl border border-white/5 bg-zinc-950/70 p-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold tracking-[0.2em] text-zinc-400">
                  VELOCIDADE
                </p>
                <p className="mt-1 text-3xl font-extrabold text-white">
                  {Math.round(speed)} Mbps{" "}
                  <span className="text-sm font-medium text-violet-300">Agora</span>
                </p>
              </div>
              <div className="flex gap-8 text-right">
                {[
                  ["MÉDIA", stats.avg, "text-white"],
                  ["MÍNIMA", stats.min, "text-white"],
                  ["MÁXIMA", stats.max, "text-violet-300"],
                ].map(([label, value, cls]) => (
                  <div key={label as string}>
                    <p className="text-[10px] font-bold tracking-widest text-zinc-500">
                      {label}
                    </p>
                    <p className={`text-sm font-bold ${cls}`}>
                      {Math.round(value as number)} Mbps
                    </p>
                  </div>
                ))}
              </div>
            </div>
            <svg viewBox="0 0 1000 220" className="mt-4 h-44 w-full" preserveAspectRatio="none">
              {[0, 20, 40, 60, 80].map((v) => (
                <g key={v}>
                  <line
                    x1="0"
                    x2="1000"
                    y1={220 - (v / 80) * 204 - 4}
                    y2={220 - (v / 80) * 204 - 4}
                    stroke="rgba(255,255,255,0.06)"
                  />
                  <text x="2" y={220 - (v / 80) * 204 - 8} fill="#71717a" fontSize="11">
                    {v}
                  </text>
                </g>
              ))}
              <path d={chart.area} fill="rgba(139,92,246,0.22)" />
              <path
                d={chart.line}
                fill="none"
                stroke="#a78bfa"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              {chart.last && (
                <circle cx={chart.last[0]} cy={chart.last[1]} r="5" fill="#c4b5fd" />
              )}
            </svg>
            <div className="mt-1 flex justify-between text-[11px] text-zinc-500">
              <span>{history.length - 1}s atrás</span>
              <span>agora</span>
            </div>
          </section>
        </main>

        {/* Fila */}
        <aside className="hidden w-72 shrink-0 border-l border-white/5 px-6 pt-8 xl:block">
          <h2 className="text-xl font-extrabold text-white">Downloads</h2>
          <p className="mt-5 flex items-center gap-2 text-[11px] font-bold tracking-widest text-zinc-400">
            NA FILA
            <span className="rounded-md bg-violet-500/20 px-1.5 py-0.5 text-violet-300">0</span>
          </p>
          <p className="mt-3 text-sm text-zinc-500">Nada esperando a vez.</p>
        </aside>
      </div>

      {/* Barra inferior */}
      <footer className="relative mt-8 flex items-center justify-between border-t border-white/5 px-6 py-3 text-xs text-zinc-400 lg:px-10">
        <div
          className="absolute left-0 top-0 h-[2px] bg-violet-500 transition-[width] duration-1000 ease-linear"
          style={{ width: `${pct}%` }}
        />
        <p>
          <span className="font-bold text-white">Resident Evil 4 (Dublado) (BR)</span>
          <span className="ml-3">{paused ? "pausado" : fmtEta(eta)}</span>
          <span className="ml-3">faltam {fmtSize(TOTAL_MB - downloaded)}</span>
          <span className="ml-3">{Math.round(speed)} Mbps</span>
        </p>
        <button className="inline-flex items-center gap-1 font-semibold text-zinc-300 hover:text-white">
          Ver tudo <ChevronUp size={14} />
        </button>
      </footer>
    </div>
  );
}
