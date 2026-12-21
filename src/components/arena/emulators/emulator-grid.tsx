import Image from "@/components/arena/image";
import { Gamepad2 } from "lucide-react";
import type { Emulator } from "@/lib/emulators";
import { cn } from "@/lib/utils";

type Props = {
  items: Emulator[];
  selectedId: string;
  onSelect: (id: string) => void;
};

export function EmulatorGrid({ items, selectedId, onSelect }: Props) {
  if (items.length === 0) {
    return <p className="mt-6 text-sm text-muted-foreground">Nenhum emulador encontrado.</p>;
  }

  return (
    <ul className="no-scrollbar mt-4 grid grid-cols-3 content-start gap-x-2.5 gap-y-3 px-1 pt-1 pb-6 xl:min-h-0 xl:flex-1 xl:overflow-y-auto">
      {items.map((emu) => {
        const active = emu.id === selectedId;
        return (
          <li key={emu.id}>
            <button
              type="button"
              onClick={() => onSelect(emu.id)}
              aria-pressed={active}
              title={`${emu.name} · ${emu.consoles.map((c) => c.name).join(", ")}`}
              className="group flex w-full flex-col gap-1.5 text-left focus-visible:outline-none"
            >
              <span
                className={cn(
                  "relative block aspect-[2/3] w-full overflow-hidden rounded-xl ring-2 ring-offset-2 ring-offset-background transition",
                  active
                    ? "ring-foreground"
                    : "ring-transparent group-hover:ring-foreground/25 group-focus-visible:ring-ring",
                )}
              >
                <span
                  className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center"
                  style={{
                    background: `radial-gradient(circle at 50% 32%, ${emu.heroColor} 0%, #000 135%)`,
                  }}
                >
                  <span className="flex size-14 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20">
                    <Gamepad2 className="size-7 text-white/80" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-black text-balance">{emu.name}</span>
                  <span className="text-[10px] font-semibold tracking-wide text-white/60 uppercase">
                    {emu.consoles[0]?.name}
                  </span>
                </span>
                <Image
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                  src={emu.art ?? `/images/emulators/cover-${emu.id}.png`}
                  alt=""
                  fill
                  sizes="150px"
                  className={cn(
                    emu.art
                      ? "bg-black/40 object-contain p-4 transition duration-300"
                      : "object-cover transition duration-300",
                    active ? "brightness-100" : "brightness-90 group-hover:brightness-105",
                  )}
                />
              </span>
              <span
                className={cn(
                  "truncate text-xs font-bold",
                  active ? "text-foreground" : "text-foreground",
                )}
              >
                {emu.name}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
