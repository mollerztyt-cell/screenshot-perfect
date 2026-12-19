"use client";

import { memo, useDeferredValue, useMemo, useState } from "react";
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
      className="relative h-full w-full object-contain"
    />
  );
}

const ConsoleTile = memo(function ConsoleTile({
  console: c,
  eager,
}: {
  console: ConsoleLogo;
  eager: boolean;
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
      <ToastButton
        aria-label={c.name}
        message={c.name}
        description="Abrindo a biblioteca desse console..."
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
      </ToastButton>
    </li>
  );
});

const ConsoleTiles = memo(function ConsoleTiles({ items }: { items: ConsoleLogo[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-6 sm:grid-cols-3 xl:grid-cols-6">
      {items.map((c, index) => (
        <ConsoleTile key={c.name} console={c} eager={index < 6} />
      ))}
    </ul>
  );
});

export function ConsoleGrid() {
  const [query, setQuery] = useState("");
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
        <ConsoleTiles items={filtered} />
        {filtered.length === 0 && (
          <p className="pt-16 text-center text-muted-foreground">Nenhum console encontrado.</p>
        )}
      </div>
    </>
  );
}
