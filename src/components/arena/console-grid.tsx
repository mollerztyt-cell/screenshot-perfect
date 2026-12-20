"use client";

import { memo, useCallback, useDeferredValue, useMemo, useState } from "react";
import { ArrowLeft, Cpu, Gamepad2, HardDrive, Info, MemoryStick, Minus, Monitor, Plus, Search, X } from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import { toast } from "sonner";
import Image from "@/components/arena/image";
import { consoles, newArrivals, type ConsoleLogo } from "@/lib/data";
import { consoleLogos } from "@/lib/console-logos";
import { cn } from "@/lib/utils";

const styleClass: Record<NonNullable<ConsoleLogo["style"]> | "default", string> = {
  default: "font-bold tracking-tight",
  italic: "font-black italic tracking-tighter",
  wide: "font-light tracking-[0.25em]",
  serif: "font-semibold tracking-wide [font-family:Georgia,serif]",
  tight: "font-black tracking-tighter",
  outline: "font-black tracking-widest",
};

function ConsoleMark({ console: c, eager }: { console: ConsoleLogo; eager: boolean }) {
  const logo = consoleLogos[c.name];
  const [failed, setFailed] = useState(false);

  if (!logo || failed) {
    return (
      <span
        aria-hidden="true"
        className={cn("relative text-center text-xl leading-tight", styleClass[c.style ?? "default"])}
        style={{ color: c.color }}
      >
        {c.name}
      </span>
    );
  }

  return (
    <img
      src={logo.src}
      alt=""
      width={176}
      height={96}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      onError={() => setFailed(true)}
      className="relative h-full w-full object-contain"
    />
  );
}

const ConsoleTile = memo(function ConsoleTile({
  console: c,
  eager,
  onOpen,
}: {
  console: ConsoleLogo;
  eager: boolean;
  onOpen: (name: string) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [keyboardFocused, setKeyboardFocused] = useState(false);
  const [pressed, setPressed] = useState(false);
  const active = hovered || keyboardFocused;
  const scale = active ? (pressed ? 1.15 : 1.36) : 1;

  return (
    <li
      className={cn("console-tile-cell h-48 min-w-0", !consoleLogos[c.name]?.blend && "console-tile")}
      data-console-active={active ? "true" : "false"}
    >
      <button
        type="button"
        id={c.name === "SWITCH 2" ? "switch-2-tile" : undefined}
        aria-label={c.name}
        onClick={() => onOpen(c.name)}
        className="console-tile-button group relative flex h-full w-full items-center justify-center rounded-3xl px-2 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
        style={{ ["--console-glow" as string]: c.color }}
        onPointerEnter={(event) => {
          if (event.pointerType !== "touch") setHovered(true);
        }}
        onPointerLeave={() => {
          setHovered(false);
          setPressed(false);
        }}
        onPointerCancel={() => {
          setHovered(false);
          setPressed(false);
        }}
        onPointerDown={(event) => {
          if (event.pointerType !== "touch") setPressed(true);
        }}
        onPointerUp={() => setPressed(false)}
        onFocus={(event) => setKeyboardFocused(event.currentTarget.matches(":focus-visible"))}
        onBlur={() => {
          setKeyboardFocused(false);
          setPressed(false);
        }}
      >
        <span
          className="console-tile-glow pointer-events-none absolute inset-2 rounded-full"
          aria-hidden="true"
        />
        <span
          className={cn(
            "console-mark pointer-events-none relative flex h-24 w-44 max-w-[88%] items-center justify-center",
            consoleLogos[c.name]?.blend && "mix-blend-screen",
          )}
          style={{
            transform: `translate3d(0, ${active ? (pressed ? -2 : -6) : 0}px, 0) scale(${scale})`,
          }}
        >
          <ConsoleMark console={c} eager={eager} />
        </span>
      </button>
    </li>
  );
});

const ConsoleTiles = memo(function ConsoleTiles({ items, onOpen }: { items: ConsoleLogo[]; onOpen: (name: string) => void }) {
  return (
    <ul className="grid grid-cols-2 gap-x-6 sm:grid-cols-3 xl:grid-cols-6">
      {items.map((c, index) => (
        <ConsoleTile key={c.name} console={c} eager={index < 6} onOpen={onOpen} />
      ))}
    </ul>
  );
});

export function ConsoleGrid() {
  const [query, setQuery] = useState("");
  const [switchOpen, setSwitchOpen] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const openConsole = useCallback((name: string) => {
    if (name !== "SWITCH 2") {
      toast(name, { description: "Abrindo a biblioteca desse console...", id: name });
      return;
    }
    let skipNotice = false;
    try { skipNotice = localStorage.getItem(SWITCH_NOTICE_KEY) === "1"; } catch { /* storage unavailable */ }
    setNoticeOpen(!skipNotice);
    setSwitchOpen(true);
  }, []);
  const deferredQuery = useDeferredValue(query);
  const filtered = useMemo(
    () => consoles.filter((c) => c.name.toLowerCase().includes(deferredQuery.trim().toLowerCase())),
    [deferredQuery],
  );

  return (
    <>
      <div className="sticky top-6 z-20 mb-8 w-full max-w-sm">
        <label htmlFor="console-search" className="sr-only">
          Buscar console ou jogo
        </label>
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          id="console-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar console ou jogo"
          className="h-10 w-full rounded-xl border border-border bg-card/95 pl-10 pr-3 text-sm transition-[border-color,box-shadow] duration-150 placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring motion-reduce:transition-none"
        />
      </div>

      <div aria-busy={query !== deferredQuery}>
        <ConsoleTiles items={filtered} onOpen={openConsole} />
        {filtered.length === 0 && (
          <p className="pt-16 text-center text-muted-foreground">Nenhum console encontrado.</p>
        )}
      </div>
      {switchOpen && <SwitchLibrary noticeOpen={noticeOpen} setNoticeOpen={setNoticeOpen} onClose={() => setSwitchOpen(false)} />}
    </>
  );
}

const SWITCH_NOTICE_KEY = "vyron.switch2.compatibility.dismissed.v1";
const switchGames = newArrivals.filter((game) => game.platform === "Nintendo Switch 2");

function SwitchLibrary({ noticeOpen, setNoticeOpen, onClose }: {
  noticeOpen: boolean;
  setNoticeOpen: (open: boolean) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");
  const [columns, setColumns] = useState(8);
  const [hideNotice, setHideNotice] = useState(false);
  const [selectedGame, setSelectedGame] = useState<string | null>(null);
  const games = switchGames.filter((game) => game.title.toLowerCase().includes(search.trim().toLowerCase()));
  const currentGame = switchGames.find((game) => game.id === selectedGame);
  const threads = typeof navigator !== "undefined" ? navigator.hardwareConcurrency : undefined;
  const ram = typeof navigator !== "undefined" ? (navigator as Navigator & { deviceMemory?: number }).deviceMemory : undefined;

  function acknowledge() {
    if (hideNotice) {
      try { localStorage.setItem(SWITCH_NOTICE_KEY, "1"); } catch { /* storage unavailable */ }
    }
    setNoticeOpen(false);
  }

  const requirements = [
    { icon: Monitor, label: "Placa de vídeo", value: "RTX 3060 / RX 6700 XT ou superior", detected: "Modelo não detectado" },
    { icon: Cpu, label: "Processador", value: "8 núcleos modernos · Ryzen 7 5700X / Core i7-12700", detected: threads ? threads + " threads disponíveis" : "Modelo não detectado" },
    { icon: MemoryStick, label: "Memória", value: "16 GB · 32 GB recomendados", detected: ram ? "Estimativa limitada do navegador: " + ram + " GB" : "Capacidade não detectada" },
    { icon: HardDrive, label: "Armazenamento", value: "SSD", detected: "Tipo de unidade não detectado" },
  ];

  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[70] bg-[#0a0a10]" />
        <Dialog.Content
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => { event.preventDefault(); document.getElementById("switch-2-tile")?.focus(); }}
          className="fixed inset-0 z-[71] flex flex-col overflow-hidden bg-[#0c0b12] text-white outline-none"
        >
          <header className="relative isolate shrink-0 overflow-hidden border-b border-white/10 px-5 py-7 sm:px-10">
            {switchGames[0] && <Image src={switchGames[0].cover} alt="" fill className="-z-20 object-cover object-[center_35%] opacity-20" priority />}
            <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#1d1230] via-[#120c1a]/90 to-[#0c0b12]/65" />
            <div className="flex flex-wrap items-center gap-4">
              <Dialog.Close aria-label="Voltar aos consoles" className="grid size-11 shrink-0 place-items-center rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-violet-400">
                <ArrowLeft className="size-5" />
              </Dialog.Close>
              <img src={consoleLogos["SWITCH 2"].src} alt="" className="h-10 w-20 object-contain" />
              <div className="mr-auto">
                <Dialog.Title className="text-xl font-bold tracking-tight sm:text-2xl">Nintendo Switch 2</Dialog.Title>
                <p className="mt-1 text-xs text-white/55">{switchGames.length} {switchGames.length === 1 ? "jogo cadastrado" : "jogos cadastrados"}</p>
              </div>
              <button id="switch-compatibility" type="button" onClick={() => { setHideNotice(false); setNoticeOpen(true); }} className="flex items-center gap-2 rounded-xl border border-violet-400/25 bg-violet-500/10 px-3 py-2.5 text-sm font-medium text-violet-200 hover:bg-violet-500/20">
                <Info className="size-4" /> Compatibilidade
              </button>
              <label className="relative min-w-44 grow sm:max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/45" />
                <input value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Buscar jogo" placeholder="Buscar jogo" className="h-11 w-full rounded-xl border border-white/10 bg-black/35 pl-10 pr-3 text-sm placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-violet-500" />
              </label>
              <div className="flex h-11 items-center rounded-xl border border-white/10 bg-black/30 text-sm" aria-label="Tamanho das capas">
                <button type="button" aria-label="Menos colunas" disabled={columns <= 4} onClick={() => setColumns((n) => n - 1)} className="grid h-full w-9 place-items-center rounded-l-xl hover:bg-white/10 disabled:opacity-30"><Minus className="size-4" /></button>
                <span className="w-7 text-center tabular-nums">{columns}</span>
                <button type="button" aria-label="Mais colunas" disabled={columns >= 10} onClick={() => setColumns((n) => n + 1)} className="grid h-full w-9 place-items-center rounded-r-xl hover:bg-white/10 disabled:opacity-30"><Plus className="size-4" /></button>
              </div>
            </div>
          </header>
          <div data-native-scroll className="flex-1 overflow-y-auto overscroll-contain px-5 py-7 sm:px-10">
            {games.length ? (
              <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, max(132px, calc((100% - ${(columns - 1) * 16}px) / ${columns}))), 1fr))` }}>
                {games.map((game) => (
                  <button type="button" key={game.id} onClick={() => setSelectedGame(game.id)} className="group overflow-hidden rounded-xl bg-[#171421] text-left ring-1 ring-white/10 transition hover:-translate-y-0.5 hover:ring-violet-400 focus-visible:outline-2 focus-visible:outline-violet-400 motion-reduce:transform-none">
                    <div className="relative aspect-[2/3] overflow-hidden">
                      <Image src={game.cover} alt="" fill className="object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transform-none" />
                      {game.badge === "Stars Pack" && <span className="absolute right-2 top-2 rounded-md bg-violet-600/95 px-2 py-1 text-[10px] font-semibold text-white">Stars Pack</span>}
                    </div>
                    <div className="px-3 py-3">
                      <p className="truncate text-sm font-semibold">{game.title}</p>
                      <p className="mt-1 text-xs text-white/45">{game.platform}</p>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex min-h-52 flex-col items-center justify-center gap-3 text-white/50"><Gamepad2 className="size-8" /><p>Nenhum jogo encontrado.</p></div>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>

      <Dialog.Root open={noticeOpen} onOpenChange={setNoticeOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-[3px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
          <Dialog.Content onCloseAutoFocus={(event) => { event.preventDefault(); document.getElementById("switch-compatibility")?.focus(); }} className="fixed left-1/2 top-1/2 z-[81] max-h-[calc(100dvh-32px)] w-[min(680px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-violet-400/20 bg-[#15111e] text-white shadow-2xl outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95">
            <div className="relative isolate overflow-hidden border-b border-white/10 bg-gradient-to-br from-violet-900/50 to-[#15111e] p-6 sm:p-8">
              <Dialog.Close aria-label="Fechar aviso" className="absolute right-4 top-4 grid size-9 place-items-center rounded-lg bg-black/25 text-white/70 hover:bg-white/10"><X className="size-5" /></Dialog.Close>
              <div className="flex items-center gap-4 pr-10">
                <div className="grid size-16 shrink-0 place-items-center rounded-2xl border border-white/10 bg-black/20"><img src={consoleLogos["SWITCH 2"].src} alt="" className="w-12 object-contain" /></div>
                <div>
                  <span className="mb-2 inline-flex rounded-md bg-amber-400/15 px-2 py-1 text-[10px] font-bold tracking-wider text-amber-300">BETA</span>
                  <Dialog.Title className="text-2xl font-bold tracking-tight sm:text-3xl">Nintendo Switch 2</Dialog.Title>
                </div>
              </div>
              <Dialog.Description className="mt-5 text-sm leading-relaxed text-white/65">A compatibilidade é experimental. Alguns jogos podem não abrir, apresentar travamentos ou rodar abaixo do esperado. O desempenho depende do seu computador e do emulador utilizado.</Dialog.Description>
            </div>
            <div className="p-6 sm:p-8">
              <h3 className="text-base font-semibold">Referência de hardware</h3>
              <p className="mb-4 mt-1 text-xs text-white/50">Configuração de referência; desempenho e compatibilidade ainda não validados pela Vyron.</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {requirements.map(({ icon: Icon, label, value, detected }) => (
                  <div key={label} className="rounded-xl border border-white/8 bg-black/20 p-4">
                    <div className="mb-2 flex items-center gap-2 text-xs font-medium text-violet-300"><Icon className="size-4" />{label}</div>
                    <p className="text-sm font-semibold leading-snug">{value}</p>
                    <p className="mt-2 text-xs leading-relaxed text-white/45">{detected}</p>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-xs leading-relaxed text-white/50">Computadores abaixo dessa referência podem apresentar quedas de FPS. A detecção completa de hardware não está disponível nesta versão.</p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 p-5 sm:px-8">
              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-white/70"><input type="checkbox" checked={hideNotice} onChange={(event) => setHideNotice(event.target.checked)} className="size-4 accent-violet-500" /> Não mostrar de novo</label>
              <button type="button" onClick={acknowledge} className="rounded-xl bg-violet-600 px-5 py-3 text-sm font-bold shadow-lg shadow-violet-600/20 transition hover:bg-violet-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300">Entendi, vamos jogar</button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <Dialog.Root open={Boolean(currentGame)} onOpenChange={(open) => { if (!open) setSelectedGame(null); }}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[80] bg-black/70" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-[81] w-[min(440px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-violet-400/20 bg-[#15111e] p-6 text-white shadow-2xl outline-none">
            <Dialog.Close aria-label="Fechar detalhes" className="absolute right-4 top-4 grid size-9 place-items-center rounded-lg hover:bg-white/10"><X className="size-5" /></Dialog.Close>
            <Dialog.Title className="pr-10 text-lg font-bold">{currentGame?.title}</Dialog.Title>
            <Dialog.Description className="mt-2 text-sm text-white/60">Nintendo Switch 2 · {currentGame?.badge}</Dialog.Description>
            <p className="mt-4 text-sm text-white/65">Informações do catálogo. A inicialização deste título ainda não está integrada nesta interface.</p>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </Dialog.Root>
  );
}
