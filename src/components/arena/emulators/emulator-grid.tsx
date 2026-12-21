import { useState } from "react";
import Image from "@/components/arena/image";
import { Gamepad2 } from "lucide-react";
import { hasAsset } from "@/lib/assets";
import type { Emulator } from "@/lib/emulators";
import { cn } from "@/lib/utils";

type Props = {
  items: Emulator[];
  installedIds: ReadonlySet<string>;
  selectedId: string;
  onSelect: (id: string) => void;
};

function EmulatorCard({
  emu,
  installed,
  active,
  onSelect,
}: {
  emu: Emulator;
  installed: boolean;
  active: boolean;
  onSelect: (id: string) => void;
}) {
  const [artFailed, setArtFailed] = useState(false);
  const coverPath = `/images/emulators/cover-${emu.id}.png`;
  // Remote icon art, else the local Lovable cover when the manifest has one.
  // No source at all (e.g. Genesis Plus GX) renders the clean fallback only,
  // never a broken <img>.
  const artSrc = emu.art ?? (hasAsset(coverPath) ? coverPath : null);
  const showArt = artSrc !== null && !artFailed;

  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(emu.id)}
        aria-pressed={active}
        title={`${emu.name} · ${emu.consoles.map((c) => c.name).join(", ")}${installed ? " · instalado" : ` · ${emu.size}`}`}
        className="group flex w-full flex-col gap-1.5 text-left focus-visible:outline-none"
      >
        <span
          className={cn(
            "relative block aspect-[2/3] w-full overflow-hidden rounded-xl transition",
            active
              ? "ring-[3px] ring-white ring-offset-2 ring-offset-background"
              : "ring-1 ring-white/10 group-hover:ring-2 group-hover:ring-white/35 group-focus-visible:ring-2 group-focus-visible:ring-ring",
          )}
        >
          {showArt ? (
            <>
              <span
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  background: `radial-gradient(circle at 50% 32%, ${emu.heroColor} 0%, #000 135%)`,
                }}
              />
              <Image
                onError={() => setArtFailed(true)}
                src={artSrc}
                alt=""
                fill
                sizes="150px"
                className={cn(
                  emu.art
                    ? "object-contain p-4 transition duration-300"
                    : "object-cover transition duration-300",
                  active ? "brightness-100" : "brightness-90 group-hover:brightness-105",
                )}
              />
            </>
          ) : (
            <span
              className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center"
              style={{
                background: `radial-gradient(circle at 50% 32%, ${emu.heroColor} 0%, #000 135%)`,
              }}
            >
              <span className="flex size-14 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20">
                <Gamepad2 className="size-7 text-white/80" aria-hidden="true" />
              </span>
              <span className="text-sm font-extrabold tracking-tight text-balance">{emu.name}</span>
              <span className="text-[10px] font-semibold tracking-wide text-white/60 uppercase">
                {emu.consoles[0]?.name}
              </span>
            </span>
          )}
          {!installed ? (
            <span className="absolute top-2 left-2 z-10 rounded-md bg-black/75 px-1.5 py-0.5 text-[10px] leading-none font-bold tabular-nums text-white shadow">
              {emu.size}
            </span>
          ) : null}
        </span>
        <span className="truncate text-[13px] font-semibold tracking-[-0.01em] text-foreground">{emu.name}</span>
      </button>
    </li>
  );
}

function Section({
  title,
  items,
  installedIds,
  selectedId,
  onSelect,
}: {
  title: string;
  items: Emulator[];
  installedIds: ReadonlySet<string>;
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  if (items.length === 0) return null;
  return (
    <section aria-label={`${title} ${items.length}`}>
      <h2 className="text-[13px] font-semibold tracking-[-0.01em] text-muted-foreground">
        {title} <span className="ml-1 text-xs font-medium tabular-nums">{items.length}</span>
      </h2>
      <ul className="mt-3 grid grid-cols-3 content-start gap-x-2.5 gap-y-3 px-1 pt-1">
        {items.map((emu) => (
          <EmulatorCard
            key={emu.id}
            emu={emu}
            installed={installedIds.has(emu.id)}
            active={emu.id === selectedId}
            onSelect={onSelect}
          />
        ))}
      </ul>
    </section>
  );
}

export function EmulatorGrid({ items, installedIds, selectedId, onSelect }: Props) {
  if (items.length === 0) {
    return <p className="mt-6 text-sm text-muted-foreground">Nenhum emulador encontrado.</p>;
  }

  const installed = items.filter((e) => installedIds.has(e.id));
  const notInstalled = items.filter((e) => !installedIds.has(e.id));

  return (
    <div className="no-scrollbar mt-5 flex flex-col gap-6 pb-6 xl:min-h-0 xl:flex-1 xl:overflow-y-auto">
      <Section
        title="Instalados"
        items={installed}
        installedIds={installedIds}
        selectedId={selectedId}
        onSelect={onSelect}
      />
      <Section
        title="Não instalados"
        items={notInstalled}
        installedIds={installedIds}
        selectedId={selectedId}
        onSelect={onSelect}
      />
    </div>
  );
}
