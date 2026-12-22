"use client";

import { useState, type CSSProperties } from "react";
import { ArrowRight } from "lucide-react";
import { currentUser, tiers } from "@/lib/data";
import { cn } from "@/lib/utils";
import { ToastButton } from "@/components/arena/toast-button";

const MAX_SALES = 2750;
const PLAYER_RATE = 12.5;

const brackets = [
  { from: 0, to: 50, rate: 25 },
  { from: 50, to: 200, rate: 27 },
  { from: 200, to: 500, rate: 30 },
  { from: 500, to: 1000, rate: 34 },
  { from: 1000, to: 2500, rate: 38 },
  { from: 2500, to: Infinity, rate: 45 },
];

const tierColors = [
  { from: "#3a2a6e", to: "#211743", badge: "#6d4ee8" },
  { from: "#5c1519", to: "#2c0b0e", badge: "#e5222f" },
  { from: "#5e2a0e", to: "#2e1407", badge: "#f26b1d" },
  { from: "#523810", to: "#291c08", badge: "#f5a00c" },
  { from: "#4b4114", to: "#26210a", badge: "#e8b912" },
  { from: "#3f2d7c", to: "#20173f", badge: "#8b5cf6" },
  {
    from: "#5d4c7d",
    to: "#2c2440",
    badge: "conic-gradient(from 0deg, #f43f5e, #f59e0b, #22d3ee, #8b5cf6, #f43f5e)",
  },
];

const formatBRL = (n: number) => `R$ ${Math.round(n).toLocaleString("pt-BR")}`;

function creatorBonus(sales: number) {
  return brackets.reduce((sum, b) => sum + Math.max(0, Math.min(sales, b.to) - b.from) * b.rate, 0);
}

function isLit(index: number, sales: number) {
  if (index === 0) return true;
  if (index === 1) return sales > 0;
  return sales >= (tiers[index]?.sales ?? 0);
}

export function EarningsSimulator() {
  const [sales, setSales] = useState(MAX_SALES);
  const currentIdx = tiers.reduce((acc, _, i) => (isLit(i, sales) ? i : acc), 0);
  const progress = (sales / MAX_SALES) * 100;

  return (
    <section className="overflow-hidden rounded-3xl border border-violet-400/15 bg-gradient-to-b from-violet-950/25 to-card/90 p-6">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div>
          <h2 className="text-xl font-bold">Até onde você chega?</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Com{" "}
            <b className="text-base text-[#c9a4f5] tabular-nums">{sales.toLocaleString("pt-BR")}</b>{" "}
            licenças vendidas no seu código
          </p>
        </div>
        <div className="flex items-center gap-8">
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Bônus simulado</p>
            <p className="text-3xl leading-tight font-black tabular-nums">
              {formatBRL(creatorBonus(sales))}
            </p>
            <p className="text-xs text-muted-foreground">
              como jogador: {formatBRL(sales * PLAYER_RATE)}
            </p>
          </div>
          <ToastButton
            message="Candidatura de criador em breve"
            description="O programa de criadores abre junto com as contas Vyron — seu código definitivo vem com a conta."
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-700 to-violet-500 px-5 py-3 text-sm font-bold text-destructive-foreground shadow-lg shadow-violet-600/30 transition hover:brightness-110"
          >
            Quero ser criador
            <ArrowRight className="size-4" aria-hidden="true" />
          </ToastButton>
        </div>
      </div>

      <label htmlFor="sales-slider" className="sr-only">
        Licenças vendidas
      </label>
      <input
        id="sales-slider"
        type="range"
        min={0}
        max={MAX_SALES}
        step={1}
        value={sales}
        onChange={(e) => setSales(Number(e.target.value))}
        style={{ "--progress": `${progress}%` } as CSSProperties}
        className="tier-range mt-6 w-full"
      />

      <ol className="mt-12 grid grid-cols-2 items-stretch gap-x-3 gap-y-12 sm:grid-cols-4 xl:grid-cols-7">
        {tiers.map((t, i) => {
          const lit = isLit(i, sales);
          const current = i === currentIdx && i !== 0;
          const color = tierColors[i] ?? tierColors[0]!;
          return (
            <li
              key={t.name}
              style={{
                minHeight: '142px',
                background: lit
                  ? `linear-gradient(to bottom, ${color.from}, ${color.to})`
                  : undefined,
                boxShadow: current
                  ? `inset 0 1px 0 0 ${i === 6 ? "#d8c8f5" : color.badge}, 0 -8px 40px -12px ${i === 6 ? "#b9a3e8" : color.badge}`
                  : undefined,
              }}
              className={cn(
                "relative flex flex-col items-center rounded-2xl border border-white/10 px-2 pt-10 pb-4 text-center transition-[background,box-shadow,transform] duration-300 motion-safe:hover:-translate-y-1",
                !lit && "bg-[#16141d]",
              )}
            >
              {i === 0 ? (
                <>
                  <span className="absolute -top-11 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap text-primary-foreground">
                    Você está aqui
                  </span>
                  <span className="absolute -top-5 flex size-11 items-center justify-center rounded-full bg-[#24367f] font-bold ring-2 ring-primary">
                    {currentUser.initial}
                  </span>
                </>
              ) : (
                <span
                  className="absolute -top-5 flex size-12 items-center justify-center [clip-path:polygon(50%_0,100%_25%,100%_75%,50%_100%,0_75%,0_25%)]"
                  style={{ background: lit ? (i === 6 ? color.badge : `linear-gradient(145deg, #ffffff, ${color.badge} 35%, ${color.to} 80%, ${color.badge})`) : "#3a3842" }}
                >
                  <span
                    className={cn(
                      "flex size-8 items-center justify-center text-[11px] font-black [clip-path:polygon(50%_0,100%_25%,100%_75%,50%_100%,0_75%,0_25%)]",
                      lit ? "text-foreground" : "text-muted-foreground",
                    )}
                    style={{
                      background: lit ? (i === 6 ? "#2a2140" : color.badge) : "#2a2830",
                      filter: lit && i !== 6 ? "brightness(0.8)" : undefined,
                    }}
                  >
                    {t.roman}
                  </span>
                </span>
              )}
              <p className={cn("text-sm font-bold", !lit && "text-muted-foreground")}>{t.name}</p>
              <p className={cn("text-xs font-semibold", !lit && "text-muted-foreground")}>
                {t.reward}
              </p>
              {t.note && <p className="mt-0.5 text-[11px] text-muted-foreground">{t.note}</p>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
