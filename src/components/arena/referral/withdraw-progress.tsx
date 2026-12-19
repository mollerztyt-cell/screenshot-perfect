import { Wallet } from "lucide-react";

export function WithdrawProgress() {
  return (
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-violet-400/15 bg-card/80 px-6 py-6">
      <div>
        <h3 className="text-lg font-bold">Faltam R$ 50,00 pra sacar</h3>
        <p className="text-sm text-muted-foreground">Mais 4 amigos e você saca.</p>
        <div className="mt-3 h-2 w-full rounded-full bg-violet-950" role="progressbar" aria-label="Progresso para saque" aria-valuenow={0} aria-valuemin={0} aria-valuemax={50} />
        <p className="mt-1 text-xs text-muted-foreground">R$ 0,00 de R$ 50,00</p>
      </div>
      <button
        type="button"
        disabled
        className="flex shrink-0 items-center gap-2 rounded-xl border border-border px-5 py-3 text-sm font-bold text-muted-foreground disabled:cursor-not-allowed"
      >
        <Wallet className="size-4" aria-hidden="true" />
        Sacar no PIX
      </button>
    </section>
  );
}
