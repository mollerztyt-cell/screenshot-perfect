import Image from "@/components/arena/image";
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
                  className="absolute inset-0 flex items-center justify-center p-3 text-center text-sm font-black"
                  style={{
                    background: `linear-gradient(160deg, ${emu.heroColor}, #000 130%)`,
                  }}
                >
                  {emu.name}
                </span>
                <Image
                  onError={(e) => {
                    e.currentTarget.hidden = true;
                  }}
                  src={emu.art ?? `/images/emulators/cover-${emu.id}.png`}
                  alt=""
                  fill
                  sizes="150px"
                  className={cn(
                    "object-cover transition duration-300",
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
