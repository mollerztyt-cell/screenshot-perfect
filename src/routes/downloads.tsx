import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/downloads")({
  component: DownloadsPage,
  head: () => pageHead("Downloads", "Acompanhe os downloads dos seus jogos no Vyron Launcher."),
});

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { FolderOpen, Inbox, Pause, Play, X } from "lucide-react";
import { EmptyState } from "@/components/arena/empty-state";
import { BurningDisc } from "@/components/arena/moments/moments";
import {
  cancelDownload,
  toggleDownloadPaused,
  useDownload,
} from "@/lib/download-store";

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
  const download = useDownload();
  const { active, paused, completed, downloadedMb: downloaded, history, error } = download;
  const [confirmingCancel, setConfirmingCancel] = useState(false);

  const speed = paused || completed ? 0 : history[history.length - 1] ?? 0;
  const pct = Math.min(100, Math.max(0, (downloaded / Math.max(1, download.totalMb)) * 100));
  const eta = speed > 0 ? ((download.totalMb - downloaded) * 8) / speed : Infinity;
  const stats = useMemo(() => {
    const vals = history.filter((v) => v > 0);
    if (vals.length === 0) return { avg: 0, min: 0, max: 0 };
    return {
      avg: vals.reduce((a, b) => a + b, 0) / vals.length,
      min: Math.min(...vals),
      max: Math.max(...vals),
    };
  }, [history]);

  // Esc fecha a confirmação de cancelamento, sem cancelar.
  useEffect(() => {
    if (!confirmingCancel) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setConfirmingCancel(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirmingCancel]);

  const chart = useMemo(() => {
    const w = 1000;
    const h = 220;
    const maxY = 80;
    const pts = history.map((v, i) => [
      34 + (i / Math.max(1, history.length - 1)) * (w - 42),
      h - (Math.min(maxY, Math.max(0, v)) / maxY) * (h - 16) - 4,
    ]);
    if (pts.length === 0) return { line: "", area: "", last: undefined };
    const line = pts
      .map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(1)},${p[1].toFixed(1)}`)
      .join(" ");
    return { line, area: `${line} L${w - 8},${h} L34,${h} Z`, last: pts[pts.length - 1] };
  }, [history]);

  if (!active && !completed && error) {
    return (
      <div className="px-6 lg:px-8">
        <h1 className="sr-only">Downloads</h1>
        <EmptyState icon={Inbox} title="Não deu pra baixar" description={error} />
      </div>
    );
  }
  if (!active && !completed) {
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
      <div className="flex flex-1">
        <main className="min-w-0 flex-1">
          {/* Hero escuro, com brilho azulado suave só no canto superior
              direito e fade pra preto embaixo (igual à referência) */}
          <section className="relative overflow-hidden bg-[#050508] px-6 lg:px-10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(42%_62%_at_84%_0%,rgba(125,165,220,0.16),transparent_68%),radial-gradient(36%_52%_at_58%_18%,rgba(190,160,150,0.05),transparent_70%),linear-gradient(to_bottom,rgba(5,5,8,0)_42%,rgba(5,5,8,0.82)_78%,#050508)]"
            />
            <div className="relative flex min-h-[430px] flex-wrap items-end gap-6 pb-10 pt-24">
              <BurningDisc
                cover={download.cover}
                title={download.gameName}
                pct={pct}
                paused={paused}
                done={completed}
              />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-violet-300">
                  {download.gameConsole}
                </p>
                <h1 className="mt-1.5 text-4xl font-extrabold tracking-tight text-white lg:text-[40px] lg:leading-[1.05]">
                  {download.gameName}
                </h1>
                <div className="mt-6 flex flex-wrap items-center gap-6">
                  {completed ? (
                    <Link
                      to="/meus-jogos"
                      className="inline-flex h-11 items-center gap-2 rounded-lg bg-violet-500 px-6 text-sm font-bold text-white shadow-[0_0_24px_rgba(139,92,246,0.55)] transition hover:bg-violet-400"
                    >
                      <Play size={16} /> Jogar
                    </Link>
                  ) : (
                    <button
                      type="button"
                      aria-pressed={paused}
                      onClick={toggleDownloadPaused}
                      className="inline-flex h-11 items-center gap-2 rounded-lg bg-violet-500 px-6 text-sm font-bold text-white shadow-[0_0_24px_rgba(139,92,246,0.55)] transition hover:bg-violet-400"
                    >
                      {paused ? <Play size={16} /> : <Pause size={16} />}
                      {paused ? "Continuar" : "Pausar"}
                    </button>
                  )}
                  <div>
                    <p className="text-[11px] font-semibold tracking-widest text-zinc-400">
                      {completed ? "PRONTO" : "TERMINA EM"}{" "}
                      <span className="ml-1 text-xl font-extrabold tracking-normal text-white">
                        {completed ? "instalado" : paused ? "pausado" : fmtEta(eta)}
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      {fmtSize(downloaded)} de {fmtSize(download.totalMb)} · {Math.floor(pct)}%
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-2.5">
                {!completed && !confirmingCancel && (
                <button
                  type="button"
                  onClick={() => setConfirmingCancel(true)}
                  className="inline-flex h-11 w-[168px] items-center gap-2 rounded-lg border border-white/15 bg-black/30 px-4 text-sm font-semibold text-zinc-200 backdrop-blur transition hover:bg-white/5"
                >
                  <X size={15} /> Cancelar
                </button>
                )}
                {!completed && confirmingCancel && (
                <div className="w-[168px] rounded-lg border border-red-400/30 bg-black/40 p-2.5 backdrop-blur" role="alertdialog" aria-label="Confirmar cancelamento do download">
                  <p className="text-xs font-semibold text-zinc-100">Cancelar o download?</p>
                  <div className="mt-2 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => { setConfirmingCancel(false); cancelDownload(); }}
                      className="h-8 flex-1 rounded-md bg-red-500/90 text-xs font-bold text-white transition hover:bg-red-500"
                    >
                      Sim, cancelar
                    </button>
                    <button
                      type="button"
                      autoFocus
                      onClick={() => setConfirmingCancel(false)}
                      className="h-8 flex-1 rounded-md bg-white/10 text-xs font-semibold text-zinc-100 transition hover:bg-white/15"
                    >
                      Voltar
                    </button>
                  </div>
                </div>
                )}
                <button
                  type="button"
                  onClick={() =>
                    toast.info("A pasta do jogo abre pelo app Windows do Vyron", {
                      description: "No navegador não dá pra abrir pastas do seu PC.",
                    })
                  }
                  className="inline-flex h-11 w-[168px] items-center gap-2 rounded-lg border border-white/15 bg-black/30 px-4 text-sm font-semibold text-zinc-200 backdrop-blur transition hover:bg-white/5"
                >
                  <FolderOpen size={15} /> Abrir pasta
                </button>
              </div>
            </div>
          </section>

          {/* Barra de progresso fina, de ponta a ponta */}
          <div
            role="progressbar"
            aria-label={`Download de ${download.gameName}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.floor(pct)}
            className="h-[3px] w-full overflow-hidden bg-white/10"
          >
            <div
              className="h-full bg-violet-500 transition-[width] duration-1000 ease-linear"
              style={{ width: `${pct}%` }}
            />
          </div>

          {/* Velocidade */}
          <section className="mx-6 mt-7 rounded-2xl border border-white/5 bg-zinc-950/70 p-6 lg:mx-10">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold tracking-[0.2em] text-zinc-400">
                  VELOCIDADE
                </p>
                <p className="mt-1 text-[28px] font-extrabold leading-none text-white">
                  {Math.round(speed)} Mbps{" "}
                  <span className="text-[13px] font-medium text-violet-300">Agora</span>
                </p>
              </div>
              <div className="flex gap-9 text-right">
                {(
                  [
                    ["MÉDIA", stats.avg, "text-white"],
                    ["MÍNIMA", stats.min, "text-white"],
                    ["MÁXIMA", stats.max, "text-violet-300"],
                  ] as const
                ).map(([label, value, cls]) => (
                  <div key={label}>
                    <p className="text-[10px] font-bold tracking-widest text-zinc-500">
                      {label}
                    </p>
                    <p className={`mt-0.5 text-sm font-bold ${cls}`}>
                      {Math.round(value)} Mbps
                    </p>
                  </div>
                ))}
              </div>
            </div>
            <svg viewBox="0 0 1000 220" className="mt-5 h-44 w-full" preserveAspectRatio="none">
              <defs>
                <linearGradient id="dl-speed-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="rgba(167,139,250,0.38)" />
                  <stop offset="100%" stopColor="rgba(139,92,246,0.05)" />
                </linearGradient>
                <filter id="dl-speed-glow" x="-20%" y="-40%" width="140%" height="180%">
                  <feGaussianBlur stdDeviation="3.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              {[0, 20, 40, 60, 80].map((v) => (
                <g key={v}>
                  <line
                    x1="34"
                    x2="1000"
                    y1={220 - (v / 80) * 204 - 4}
                    y2={220 - (v / 80) * 204 - 4}
                    stroke="rgba(255,255,255,0.06)"
                  />
                  <text x="0" y={220 - (v / 80) * 204} fill="#71717a" fontSize="11">
                    {v}
                  </text>
                </g>
              ))}
              {/* Linha tracejada da média */}
              <line
                x1="34"
                x2="1000"
                y1={220 - (Math.min(80, stats.avg) / 80) * 204 - 4}
                y2={220 - (Math.min(80, stats.avg) / 80) * 204 - 4}
                stroke="rgba(255,255,255,0.22)"
                strokeDasharray="3 5"
              />
              <path d={chart.area} fill="url(#dl-speed-fill)" />
              <path
                d={chart.line}
                fill="none"
                stroke="#a78bfa"
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
                filter="url(#dl-speed-glow)"
                vectorEffect="non-scaling-stroke"
              />
              {chart.last && (
                <>
                  <circle cx={chart.last[0]} cy={chart.last[1]} r="9" fill="rgba(196,181,253,0.35)" />
                  <circle cx={chart.last[0]} cy={chart.last[1]} r="4" fill="#ede9fe" />
                </>
              )}
            </svg>
            <div className="relative mt-1 h-4 text-[11px] text-zinc-500">
              <span className="absolute left-8">1m 30s atrás</span>
              <span className="absolute left-[36%]">1m atrás</span>
              <span className="absolute left-[66%]">30s atrás</span>
              <span className="absolute right-0">agora</span>
            </div>
          </section>
        </main>

        {/* Fila */}
        <aside className="hidden w-[300px] shrink-0 border-l border-white/5 px-7 pt-10 xl:block">
          <h2 className="text-xl font-extrabold text-white">Downloads</h2>
          <p className="mt-6 flex items-center gap-2 text-[11px] font-bold tracking-widest text-zinc-400">
            NA FILA
            <span className="rounded-md bg-violet-500/20 px-1.5 py-0.5 text-violet-300">0</span>
          </p>
          <p className="mt-3 text-sm text-zinc-500">Nada esperando a vez.</p>
        </aside>
      </div>
    </div>
  );
}
