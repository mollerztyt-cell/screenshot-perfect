import { useEffect, useRef, type CSSProperties } from "react";
import { Check } from "lucide-react";
import { EMULATOR_ICONS } from "@/components/arena/emulators/emulator-icons";
import {
  ConsoleFigures,
  consolesLabel,
  stageConsole,
} from "@/components/arena/emulators/emulator-stage";
import type { Emulator } from "@/lib/emulators";

type Props = {
  items: Emulator[];
  installedIds: ReadonlySet<string>;
  selectedId: string;
  onSelect: (id: string) => void;
};

/** A lista segue a marca do console, que é o que a pessoa reconhece. */
const SHELVES: Array<{ title: string; ids: string[] }> = [
  { title: "PlayStation", ids: ["pcsx2", "duckstation", "rpcs3", "ppsspp"] },
  {
    title: "Nintendo",
    ids: [
      "dolphin",
      "cemu",
      "rmg",
      "snes9x",
      "mesen",
      "mgba",
      "sameboy",
      "melonds",
      "azahar",
      "eden",
      "ryujinx",
      "sudachi",
      "eglantine",
      "pokemini",
    ],
  },
  { title: "Xbox", ids: ["xenia", "xemu"] },
  { title: "Sega", ids: ["genesis-plus-gx", "flycast", "mednafen"] },
  {
    title: "Clássicos e fliperama",
    ids: ["retroarch", "mame", "finalburn-neo", "stella", "fs-uae", "opera", "beetle-neopop"],
  },
];

function EmulatorCard({
  emulator,
  installed,
  active,
  onSelect,
}: {
  emulator: Emulator;
  installed: boolean;
  active: boolean;
  onSelect: (id: string) => void;
}) {
  const main = emulator.consoles[0];
  const label = consolesLabel(emulator);
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(emulator.id)}
        aria-pressed={active}
        data-pad-first={active ? "" : undefined}
        aria-label={`${emulator.name}, ${label}${installed ? ", instalado" : ""}`}
        className="em-card"
        style={main && ({ "--em-tint": stageConsole(main).tint } as CSSProperties)}
      >
        <ConsoleFigures emulator={emulator} className="em-card-figure" />
        <span className="em-card-foot">
          <img
            src={EMULATOR_ICONS[emulator.id]}
            alt=""
            draggable={false}
            className="em-card-icon"
          />
          <span className="min-w-0 flex-1">
            <span className="em-card-name">{emulator.name}</span>
            <span className="em-card-console">{label}</span>
          </span>
          {installed && (
            <span className="em-card-check">
              <Check aria-hidden="true" className="size-3" strokeWidth={3.5} />
            </span>
          )}
        </span>
      </button>
    </li>
  );
}

export function EmulatorGrid({ items, installedIds, selectedId, onSelect }: Props) {
  const listRef = useRef<HTMLDivElement>(null);

  // Instalou: o card muda pra prateleira de cima, a lista vai junto.
  useEffect(() => {
    const list = listRef.current;
    if (!list || installedIds.size === 0 || list.scrollHeight <= list.clientHeight) return;
    list.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest" });
  }, [installedIds]);

  if (items.length === 0) {
    return <p className="mt-6 text-sm text-muted-foreground">Nenhum emulador encontrado.</p>;
  }

  const placed = new Set(SHELVES.flatMap((shelf) => shelf.ids));
  const shelves = [
    { title: "Instalados", emulators: items.filter((item) => installedIds.has(item.id)) },
    ...SHELVES.map(({ title, ids }) => ({
      title,
      emulators: ids
        .map((id) => items.find((item) => item.id === id && !installedIds.has(id)))
        .filter((item) => item !== undefined),
    })),
    // Emulador novo que ainda não ganhou prateleira.
    {
      title: "Outros",
      emulators: items.filter((item) => !placed.has(item.id) && !installedIds.has(item.id)),
    },
  ].filter((shelf) => shelf.emulators.length > 0);

  return (
    <div ref={listRef} className="em-list no-scrollbar">
      {shelves.map(({ title, emulators }) => (
        <section key={title} aria-label={title}>
          <h2 className="em-shelf-title">{title}</h2>
          <ul className="em-shelf">
            {emulators.map((emulator) => (
              <EmulatorCard
                key={emulator.id}
                emulator={emulator}
                installed={installedIds.has(emulator.id)}
                active={emulator.id === selectedId}
                onSelect={onSelect}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
