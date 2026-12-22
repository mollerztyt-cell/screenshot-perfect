"use client";

import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import {
  demoInstalledEmulatorIds,
  emulators,
  loadInstalledEmulatorIds,
} from "@/lib/emulators";
import { EmulatorGrid } from "@/components/arena/emulators/emulator-grid";
import { EmulatorHero } from "@/components/arena/emulators/emulator-hero";
import {
  AdjustmentsPanel,
  ConsolesPanel,
  GraphicsPanel,
} from "@/components/arena/emulators/emulator-panels";

export function EmulatorBrowser({ demo = false }: { demo?: boolean }) {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(demo ? "pcsx2" : (emulators[0]?.id ?? ""));
  const [installedIds, setInstalledIds] = useState<string[]>(() =>
    demo ? demoInstalledEmulatorIds() : [],
  );

  useEffect(() => {
    // Sem duplicar: id repetido no storage inflava a contagem de instalados
    // (a grade já deduplicava pelo Set, o número no topo não).
    const ids = [...new Set(demo ? demoInstalledEmulatorIds() : loadInstalledEmulatorIds())];
    setInstalledIds(ids);
    if (ids.length > 0) setSelectedId(ids[0]!);
  }, [demo]);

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
  const installedCount = installedIds.length;

  return (
    <div className="flex flex-col gap-6 px-6 pt-10 pb-6 xl:h-dvh xl:px-8 xl:pt-12 xl:flex-row xl:overflow-hidden xl:pb-0">
      <div className="flex w-full flex-col xl:min-h-0 xl:w-[460px] xl:shrink-0">
        <h1 className="text-[42px] leading-none font-extrabold tracking-[-0.03em]">Emuladores</h1>
        <p className="mt-2.5 text-[13px] font-medium tracking-[-0.01em] text-muted-foreground">
          <b className="font-bold text-foreground tabular-nums">{emulators.length}</b> emuladores
          {installedCount > 0 ? (
            <>
              {" · "}
              <b className="font-bold text-emerald-400 tabular-nums">{installedCount}</b>{" "}
              {installedCount === 1 ? "instalado" : "instalados"}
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
          onSelect={setSelectedId}
        />
      </div>

      <div className="no-scrollbar flex flex-1 flex-col gap-4 pb-6 xl:min-h-0 xl:overflow-y-auto">
        <EmulatorHero emulator={selected} installed={installed.has(selected.id)} />

        {selected.settings ? (
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <GraphicsPanel key={selected.id} emulator={selected} />
            <div className="flex flex-col gap-4">
              {selected.hasAdjustments ? (
                <AdjustmentsPanel
                  key={`adj-${selected.id}`}
                  emulator={selected}
                  installed={installed.has(selected.id)}
                />
              ) : null}
              <ConsolesPanel emulator={selected} />
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {selected.hasAdjustments ? (
              <AdjustmentsPanel
                key={`adj-${selected.id}`}
                emulator={selected}
                installed={installed.has(selected.id)}
              />
            ) : null}
            <ConsolesPanel emulator={selected} />
          </div>
        )}
      </div>
    </div>
  );
}
