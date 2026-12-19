"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { consoles, type ConsoleLogo } from "@/lib/data";
import { consoleLogos } from "@/lib/console-logos";
import { cn } from "@/lib/utils";
import { ToastButton } from "@/components/arena/toast-button";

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
      className={cn(
        "relative h-24 w-44 max-w-full object-contain transition-[transform,scale] duration-200 ease-out motion-safe:group-hover:scale-105 motion-safe:group-focus-visible:scale-105",
        logo.blend && "mix-blend-screen",
      )}
    />
  );
}

export function ConsoleGrid() {
  const [query, setQuery] = useState("");
  const filtered = useMemo(
    () => consoles.filter((c) => c.name.toLowerCase().includes(query.trim().toLowerCase())),
    [query],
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
          className="h-10 w-full rounded-xl border border-border bg-card/90 pl-10 pr-3 text-sm backdrop-blur placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      <ul className="grid grid-cols-2 gap-x-6 sm:grid-cols-3 xl:grid-cols-6">
        {filtered.map((c, index) => (
          <li key={c.name}>
            <ToastButton
              aria-label={c.name}
              message={c.name}
              description="Abrindo a biblioteca desse console..."
              className="group relative flex h-48 w-full items-center justify-center rounded-3xl px-2 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-primary"
              style={{ ["--glow" as string]: c.color }}
            >
              <span
                className="absolute inset-6 rounded-full opacity-0 blur-3xl transition-opacity duration-200 group-hover:opacity-20 group-focus-visible:opacity-20 motion-reduce:transition-none"
                style={{ background: c.color }}
                aria-hidden="true"
              />
              <ConsoleMark key={c.name} console={c} eager={index < 12} />
            </ToastButton>
          </li>
        ))}
      </ul>
      {filtered.length === 0 && (
        <p className="pt-16 text-center text-muted-foreground">Nenhum console encontrado.</p>
      )}
    </>
  );
}
