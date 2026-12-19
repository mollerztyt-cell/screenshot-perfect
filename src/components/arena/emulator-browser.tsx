"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { emulators } from "@/lib/emulators";
import { EmulatorGrid } from "@/components/arena/emulators/emulator-grid";
import { EmulatorHero } from "@/components/arena/emulators/emulator-hero";
import {
  AdjustmentsPanel,
  ConsolesPanel,
  GraphicsPanel,
} from "@/components/arena/emulators/emulator-panels";

export function EmulatorBrowser() {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(emulators[0]?.id ?? "");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return emulators;
    return emulators.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.consoles.some((c) => c.name.toLowerCase().includes(q)),
    );
  }, [query]);

  const selected = emulators.find((e) => e.id === selectedId) ?? emulators[0]!;

  return (
    <div className="flex flex-col gap-6 p-6 xl:h-dvh xl:flex-row xl:overflow-hidden xl:pb-0">
      <div className="flex w-full flex-col xl:min-h-0 xl:w-[460px] xl:shrink-0">
        <h1 className="text-5xl font-black tracking-tight">Emuladores</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          <b className="text-foreground">{emulators.length}</b> emuladores
        </p>
        <div className="relative mt-4">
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
            className="h-10 w-full rounded-xl bg-card pr-3 pl-10 text-sm placeholder:text-muted-foreground focus:ring-2 focus:ring-ring focus:outline-none"
          />
        </div>
        <EmulatorGrid items={filtered} selectedId={selected.id} onSelect={setSelectedId} />
      </div>

      <div className="no-scrollbar flex flex-1 flex-col gap-4 pb-6 xl:min-h-0 xl:overflow-y-auto">
        <EmulatorHero emulator={selected} />

        {selected.settings ? (
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <GraphicsPanel key={selected.id} emulator={selected} />
            <div className="flex flex-col gap-4">
              {selected.hasAdjustments ? <AdjustmentsPanel emulator={selected} /> : null}
              <ConsolesPanel emulator={selected} />
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {selected.hasAdjustments ? <AdjustmentsPanel emulator={selected} /> : null}
            <ConsolesPanel emulator={selected} />
          </div>
        )}
      </div>
    </div>
  );
}
