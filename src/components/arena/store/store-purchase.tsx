import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { grantComfort, useComfort } from "@/lib/comfort";
import {
  mobileComfortCombo,
  mobileComfortSeparatePrice,
  shouldOfferMobileComfortCombo,
  type storeProducts,
} from "@/lib/store-products";
import { cn } from "@/lib/utils";

export type StoreProduct = (typeof storeProducts)[number];

const ownedKey = (id: string) => `vyron.owned.${id}`;
const OWNED_EVENT = "vyron:owned-changed";

function readCount(id: string): number {
  try {
    const count = Number.parseInt(window.localStorage.getItem(ownedKey(id)) ?? "", 10);
    return Number.isFinite(count) && count > 0 ? count : 0;
  } catch {
    return 0;
  }
}

/** Quantas licenças de presente já foram compradas neste navegador. */
export function useGiftCount(): number {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const sync = () => setCount(readCount("licenca"));
    sync();
    window.addEventListener(OWNED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(OWNED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return count;
}

export function useOwned(id: string): [boolean, (combo?: boolean) => boolean] {
  const comfort = useComfort();
  const [owned, setOwned] = useState(false);
  useEffect(() => {
    const sync = () => {
      // Licença Adicional é "cada uma" (presente): nunca vira "já é seu",
      // senão a segunda licença fica impossível de comprar.
      if (id === "licenca") {
        setOwned(false);
        return;
      }
      if (id === "comfort") {
        setOwned(comfort);
        return;
      }
      try {
        setOwned(window.localStorage.getItem(ownedKey(id)) === "1");
      } catch {
        setOwned(false);
      }
    };
    sync();
    window.addEventListener(OWNED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(OWNED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [id, comfort]);
  const buy = (combo = false): boolean => {
    // Compra simulada (sem pagamento real): pagamento/conta vêm com o Supabase.
    // Combo só existe na compra do Mobile; fora dela, ignora a flag.
    const isCombo = combo && id === "mobile";
    // Snapshot pra desfazer escrita parcial: se gravar o Mobile e falhar no
    // Comfort, o combo some da oferta e a pessoa perde o desconto.
    const keys = isCombo ? [ownedKey("mobile"), ownedKey("comfort")] : [ownedKey(id)];
    const previous = new Map<string, string | null>();
    try {
      for (const key of keys) previous.set(key, window.localStorage.getItem(key));
      if (id === "licenca") {
        window.localStorage.setItem(ownedKey(id), String(readCount(id) + 1));
      } else {
        for (const key of keys) window.localStorage.setItem(key, "1");
      }
      if ((id === "comfort" || isCombo) && !grantComfort()) {
        throw new Error("comfort não gravou");
      }
    } catch {
      for (const [key, value] of previous) {
        try {
          if (value === null) window.localStorage.removeItem(key);
          else window.localStorage.setItem(key, value);
        } catch {
          /* storage indisponível */
        }
      }
      return false;
    }
    if (id !== "licenca") setOwned(true);
    window.dispatchEvent(new Event(OWNED_EVENT));
    return true;
  };
  return [owned, buy];
}

function Choice({
  checked,
  value,
  title,
  description,
  price,
  before,
  onChoose,
}: {
  checked: boolean;
  value: string;
  title: string;
  description: string;
  price: string;
  before?: string;
  onChoose: () => void;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary",
        checked
          ? "border-primary bg-primary/10"
          : "border-white/10 bg-white/5 hover:border-white/25",
      )}
    >
      <input
        type="radio"
        name="mobile-comfort-choice"
        value={value}
        checked={checked}
        onChange={onChoose}
        className="mt-1 size-5 shrink-0 accent-violet-500"
      />
      <span className="min-w-0 flex-1">
        <span className="block font-bold">{title}</span>
        <span className="mt-0.5 block text-sm text-muted-foreground">{description}</span>
      </span>
      <span className="shrink-0 text-right">
        {before && (
          <span className="block text-sm text-muted-foreground line-through tabular-nums">
            {before}
          </span>
        )}
        <span className="block font-extrabold tabular-nums">{price}</span>
      </span>
    </label>
  );
}

export function BuyDialog({
  product,
  onBuy,
  onBought,
  trigger,
}: {
  product: StoreProduct;
  onBuy: (combo?: boolean) => boolean;
  onBought: () => void;
  trigger: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<"combo" | "mobile">("combo");
  const hasComfort = useComfort();
  const showCombo = product.id === "mobile" && shouldOfferMobileComfortCombo(false, hasComfort);

  function confirm() {
    if (!onBuy(showCombo && choice === "combo")) {
      toast.error("Não deu pra registrar a compra simulada", {
        description:
          "O navegador bloqueou o armazenamento local. Libere o armazenamento deste site e tente de novo.",
      });
      return;
    }
    setOpen(false);
    onBought();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        // Reabrir volta pro combo: a escolha anterior não fica presa.
        if (next) setChoice("combo");
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-md border-white/10 bg-[#100d19]">
        <DialogTitle>{showCombo ? "Jogar no celular" : `Comprar ${product.title}`}</DialogTitle>
        <DialogDescription>
          {showCombo
            ? "Pagamento único, sem mensalidade."
            : `${product.price} · ${product.priceLabel.toLowerCase()}.`}
        </DialogDescription>
        {showCombo ? (
          <div role="radiogroup" aria-label="Como você quer comprar" className="grid gap-3">
            <Choice
              checked={choice === "combo"}
              value="combo"
              title={mobileComfortCombo.title}
              description="Tudo que você precisa pra jogar no celular."
              before={mobileComfortSeparatePrice()}
              price={mobileComfortCombo.price}
              onChoose={() => setChoice("combo")}
            />
            <Choice
              checked={choice === "mobile"}
              value="mobile"
              title="Só o Mobile"
              description="Só funciona junto com o Comfort."
              price={product.price}
              onChoose={() => setChoice("mobile")}
            />
          </div>
        ) : product.id === "mobile" ? (
          <p className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm font-semibold text-violet-200">
            {hasComfort ? "Você já tem o Comfort" : "Precisa também do Vyron Comfort"}
          </p>
        ) : null}
        <button
          type="button"
          data-pad-first
          onClick={confirm}
          className="inline-flex min-h-12 w-full items-center justify-center rounded-2xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Confirmar · {showCombo && choice === "combo" ? mobileComfortCombo.price : product.price}
        </button>
        <p className="text-center text-xs text-muted-foreground">
          Compra simulada: nada é cobrado agora, e o item fica ativo neste navegador.
        </p>
      </DialogContent>
    </Dialog>
  );
}
