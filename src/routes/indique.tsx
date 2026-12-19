import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/indique")({
  component: IndiquePage,
  head: () =>
    pageHead(
      "Indique e ganhe",
      "Compartilhe seu código Vyron, acompanhe ganhos e simule sua patente de criador.",
    ),
});

import { ArrowRight } from "lucide-react";
import { EarningsSimulator } from "@/components/arena/referral/earnings-simulator";
import { ReferralCode } from "@/components/arena/referral/referral-code";
import { WithdrawProgress } from "@/components/arena/referral/withdraw-progress";

const steps = [
  { title: "Você se candidata", text: "Manda o link das suas redes. Leva um minuto." },
  {
    title: "A gente aprova",
    text: "A equipe olha seu perfil. Aprovou, seu código de criador já fica ativo.",
  },
  {
    title: "Você fatura",
    text: "Divulga o código e cada licença vendida por ele vira dinheiro no seu saldo.",
  },
];

function IndiquePage() {
  return (
    <div className="relative min-h-full overflow-hidden">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[600px] bg-[radial-gradient(ellipse_at_top_left,_var(--color-accent),_transparent_60%)]"
        aria-hidden="true"
      />
      <div className="relative mx-auto flex max-w-6xl flex-col gap-8 px-6 pt-12 pb-16">
        <header>
          <h1 className="text-4xl font-bold tracking-tight">Indique e ganhe</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
            Você já ganha indicando. Se cria conteúdo, sobe de patente e cada venda rende mais, no
            mesmo saldo.
          </p>
        </header>

        <EarningsSimulator />

        <div className="grid items-start gap-8 lg:grid-cols-[2fr_1fr]">
          <div className="flex flex-col gap-8">
            <ReferralCode />
            <WithdrawProgress />
          </div>
          <section className="flex flex-col rounded-3xl bg-card/80 p-7">
            <p className="text-sm">Disponível pra saque</p>
            <p className="mt-1 font-mono text-4xl font-bold">R$ 0,00</p>
            <dl className="mt-6 flex flex-col gap-3 border-b border-border pb-6 font-mono text-sm">
              <div className="flex items-center gap-2">
                <dt className="font-sans">Total que rendeu</dt>
                <span className="flex-1 border-b border-dotted border-border" aria-hidden="true" />
                <dd className="font-bold">R$ 0,00</dd>
              </div>
              <div className="flex items-center gap-2">
                <dt className="font-sans">Já sacado</dt>
                <span className="flex-1 border-b border-dotted border-border" aria-hidden="true" />
                <dd className="font-bold">R$ 0,00</dd>
              </div>
            </dl>
            <h2 className="mt-6 border-b border-border pb-3 text-lg font-bold">Extrato</h2>
            <p className="flex flex-1 items-center justify-center py-10 text-center text-sm leading-relaxed text-muted-foreground">
              Nada por aqui ainda. O primeiro bônus aparece assim que um amigo entrar pelo seu link.
            </p>
          </section>
        </div>

        <section aria-labelledby="como-funciona" className="mt-8">
          <h2 id="como-funciona" className="text-2xl font-bold">
            Como funciona
          </h2>
          <ol className="mt-8 grid gap-8 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title} className="relative flex flex-col gap-2">
                <div className="mb-3 flex items-center">
                  <span
                    className={
                      i === 0
                        ? "flex size-10 items-center justify-center rounded-full bg-destructive font-bold"
                        : "flex size-10 items-center justify-center rounded-full border border-border bg-background font-bold"
                    }
                  >
                    {i + 1}
                  </span>
                  {i < steps.length - 1 && (
                    <span
                      className="ml-0 hidden h-px flex-1 bg-border md:block"
                      aria-hidden="true"
                    />
                  )}
                </div>
                <h3 className="font-bold">{s.title}</h3>
                <p className="max-w-xs text-sm leading-relaxed text-foreground">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-8 flex flex-col items-start justify-between gap-6 rounded-3xl bg-gradient-to-r from-destructive/30 to-card/60 p-10 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-bold">Bora começar?</h2>
            <p className="mt-1 text-sm text-foreground">
              Leva um minuto. A gente confere e te responde aqui mesmo no launcher.
            </p>
          </div>
          <button
            type="button"
            className="flex items-center gap-2 rounded-xl bg-destructive px-7 py-3.5 font-bold text-destructive-foreground shadow-lg shadow-destructive/30 transition hover:brightness-110"
          >
            Quero ser criador
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        </section>
      </div>
    </div>
  );
}
