"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import { toast } from "sonner";
import {
  demoInstalledEmulatorIds,
  emulators,
  INSTALLED_EMULATORS_STORAGE_KEY,
  loadInstalledEmulatorIds,
} from "@/lib/emulators";
import { EmulatorGrid } from "@/components/arena/emulators/emulator-grid";
import { EmulatorHero } from "@/components/arena/emulators/emulator-hero";
import { isCollection, stageConsole } from "@/components/arena/emulators/emulator-stage";
import {
  AdjustmentsPanel,
  ConsolesPanel,
  GamesPanel,
  GraphicsPanel,
} from "@/components/arena/emulators/emulator-panels";
import "./emulators/emulators.css";

type EmulatorBridge = {
  list: () => Promise<Array<{ id: string; installed: boolean }>>;
  install: (id: string) => Promise<unknown>;
  uninstall: (id: string) => Promise<unknown>;
  onProgress: (listener: (p: { emulatorId: string; percent?: number; status: string }) => void) => () => void;
};
const emulatorBridge = (): EmulatorBridge | undefined =>
  typeof window === "undefined"
    ? undefined
    : (window as { vyronDesktop?: { emulators?: EmulatorBridge } }).vyronDesktop?.emulators;

/** Quem abre a tela sem nada instalado começa pelo PlayStation 2. */
const FIRST = "pcsx2";
const TICK_MS = 90;

export function EmulatorBrowser({ demo = false }: { demo?: boolean }) {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(FIRST);
  /** Console escolhido dentro do emulador (Dolphin: GameCube ou Wii). */
  const [pickedKey, setPickedKey] = useState<string | null>(null);
  const [installedIds, setInstalledIds] = useState<string[]>(() =>
    demo ? demoInstalledEmulatorIds() : [],
  );
  /** Instalação simulada em andamento: id -> quanto já baixou. */
  const [downloads, setDownloads] = useState<Record<string, number>>({});

  useEffect(() => {
    // Sem duplicar: id repetido no storage inflava a contagem de instalados
    // (a grade já deduplicava pelo Set, o número no topo não).
    const ids = [...new Set(demo ? demoInstalledEmulatorIds() : loadInstalledEmulatorIds())];
    setInstalledIds(ids);
    if (ids.length > 0) setSelectedId(ids[0]!);
    // No app Windows quem manda é o disco: detecta instalado de verdade.
    const bridge = demo ? undefined : emulatorBridge();
    if (bridge) {
      bridge.list().then((list) => {
        const real = list.filter((item) => item.installed).map((item) => item.id);
        setInstalledIds(real);
        try { window.localStorage.setItem(INSTALLED_EMULATORS_STORAGE_KEY, JSON.stringify(real)); } catch { /* segue */ }
      }).catch(() => { /* mantém o salvo */ });
    }
  }, [demo]);

  const changeInstalled = (change: (ids: string[]) => string[]) => {
    setInstalledIds((ids) => {
      const next = change(ids);
      try {
        if (!demo) {
          window.localStorage.setItem(INSTALLED_EMULATORS_STORAGE_KEY, JSON.stringify(next));
        }
      } catch {
        /* storage indisponível: vale só até fechar a tela */
      }
      return next;
    });
  };

  // Simulação: no app Windows, quem conta o andamento é o download de verdade.
  const busy = Object.keys(downloads).length > 0;
  useEffect(() => {
    if (!busy || emulatorBridge()) return;
    const timer = window.setInterval(() => {
      setDownloads((current) =>
        Object.fromEntries(
          Object.entries(current).map(([id, done]) => [
            id,
            Math.min(100, done + 1.5 + Math.random() * 4),
          ]),
        ),
      );
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [busy]);

  const finished = Object.keys(downloads).find((id) => downloads[id] === 100);
  useEffect(() => {
    if (!finished) return;
    setDownloads((current) =>
      Object.fromEntries(Object.entries(current).filter(([id]) => id !== finished)),
    );
    changeInstalled((ids) => [...new Set([...ids, finished])]);
    toast(`${emulators.find((item) => item.id === finished)?.name} instalado`, {
      description: "Simulação: no app Windows ele baixa de verdade.",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  useEffect(() => {
    const bridge = emulatorBridge();
    if (!bridge) return;
    return bridge.onProgress((progress) => {
      if (progress.status === "completed") {
        setDownloads((current) => Object.fromEntries(Object.entries(current).filter(([id]) => id !== progress.emulatorId)));
        changeInstalled((ids) => [...new Set([...ids, progress.emulatorId])]);
      } else if (typeof progress.percent === "number") {
        setDownloads((current) => ({ ...current, [progress.emulatorId]: progress.percent! }));
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const installSelected = () => {
    const bridge = emulatorBridge();
    if (!bridge) {
      setDownloads((others) => (selected.id in others ? others : { ...others, [selected.id]: 0 }));
      return;
    }
    setDownloads((others) => ({ ...others, [selected.id]: 0 }));
    bridge.install(selected.id).catch((error: Error) => {
      setDownloads((current) => Object.fromEntries(Object.entries(current).filter(([id]) => id !== selected.id)));
      toast.error(`Não consegui instalar o ${selected.name}`, { description: error.message });
    });
  };

  const uninstallSelected = () => {
    const bridge = emulatorBridge();
    if (!bridge) { changeInstalled((ids) => ids.filter((id) => id !== selected.id)); return; }
    bridge.uninstall(selected.id)
      .then(() => changeInstalled((ids) => ids.filter((id) => id !== selected.id)))
      .catch((error: Error) => toast.error(error.message));
  };

  const installed = useMemo(() => new Set(installedIds), [installedIds]);

  const filtered = useMemo(() => {
    // Sem acento dos dois lados ("pokemon" acha Pokémon mini) e pelo id
    // também ("ps2", "3ds", "switch2" acham o console certo).
    const fold = (s: string) =>
      s
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
    const q = fold(query.trim());
    if (!q) return emulators;
    return emulators.filter(
      (e) =>
        fold(e.name).includes(q) ||
        fold(e.id).includes(q) ||
        e.consoles.some((c) => fold(c.name).includes(q) || fold(c.id).includes(q)),
    );
  }, [query]);

  const selected = emulators.find((e) => e.id === selectedId) ?? emulators[0]!;
  const consoles = useMemo(() => selected.consoles.map(stageConsole), [selected]);
  const picked = consoles.find((item) => item.key === pickedKey) ?? null;
  const current = picked ?? consoles[0]!;
  const isInstalled = installed.has(selected.id);

  // Escolheu lá embaixo (ou com a tela estreita): o palco volta pra vista.
  const sideRef = useRef<HTMLDivElement>(null);
  const showStage = () =>
    sideRef.current?.firstElementChild?.scrollIntoView({ block: "nearest", behavior: "smooth" });

  const select = (id: string) => {
    setSelectedId(id);
    setPickedKey(null);
    showStage();
  };

  const pick = (key: string) => {
    setPickedKey(key);
    showStage();
  };

  return (
    <div className="flex flex-col gap-6 px-6 pt-10 pb-6 xl:h-dvh xl:flex-row xl:overflow-hidden xl:px-8 xl:pt-12 xl:pb-0">
      {/* Tira o fundo branco das poucas fotos que não vêm recortadas. */}
      <svg aria-hidden="true" width="0" height="0" className="absolute">
        <filter id="em-no-white" x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
          <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -5 -5 -5 14.85 0" />
        </filter>
      </svg>

      <div className="flex w-full flex-col xl:min-h-0 xl:w-[380px] xl:shrink-0 2xl:w-[440px]">
        <h1 className="text-[42px] leading-none font-extrabold tracking-[-0.03em]">Emuladores</h1>
        <p className="mt-2.5 text-[13px] font-medium tracking-[-0.01em] text-muted-foreground">
          <b className="font-bold text-foreground tabular-nums">{emulators.length}</b> emuladores
          {installedIds.length > 0 ? (
            <>
              {" · "}
              <b className="font-bold text-emerald-400 tabular-nums">{installedIds.length}</b>{" "}
              {installedIds.length === 1 ? "instalado" : "instalados"}
            </>
          ) : null}
        </p>
        <div className="relative mt-5">
          <label htmlFor="emu-search" className="sr-only">
            Buscar emulador ou console
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            id="emu-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar emulador ou console"
            className="h-11 w-full rounded-xl bg-card pr-3 pl-10 text-sm font-medium tracking-[-0.01em] placeholder:font-normal placeholder:text-muted-foreground/70 focus:ring-2 focus:ring-ring focus:outline-none"
          />
        </div>
        <EmulatorGrid
          items={filtered}
          installedIds={installed}
          selectedId={selected.id}
          onSelect={select}
        />
      </div>

      <div ref={sideRef} className="em-side no-scrollbar">
        <EmulatorHero
          emulator={selected}
          current={current}
          picked={picked}
          onPick={pick}
          installed={isInstalled}
          progress={downloads[selected.id]}
          onInstall={installSelected}
          onUninstall={uninstallSelected}
        />

        <div className={selected.settings ? "em-panels" : "flex flex-col gap-4"}>
          {selected.settings ? <GraphicsPanel key={selected.id} emulator={selected} /> : null}
          <div className="flex min-w-0 flex-col gap-4">
            <GamesPanel key={current.key} item={current} />
            {selected.hasAdjustments && isInstalled ? (
              <AdjustmentsPanel key={`adj-${selected.id}`} emulator={selected} />
            ) : null}
          </div>
        </div>
        {isCollection(selected) ? (
          <ConsolesPanel emulator={selected} pickedKey={picked?.key ?? null} onPick={pick} />
        ) : null}
      </div>
    </div>
  );
}
