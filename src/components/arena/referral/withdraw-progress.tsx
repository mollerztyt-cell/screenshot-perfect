import { Wallet } from "lucide-react";

export function WithdrawProgress() {
  return (
    <section className="flex items-center justify-between gap-6 rounded-3xl bg-card/80 px-8 py-7">
      <div>
        <h3 className="text-lg font-bold">Faltam R$ 50,00 pra sacar</h3>
        <p className="text-sm text-muted-foreground">Mais 4 amigos e você saca.</p>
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
