"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Link2, Pencil } from "lucide-react";
import { ToastButton } from "@/components/arena/toast-button";

// Placeholder do Vyron: código/link definitivos vêm com a conta (Supabase).
const CODE = "VYRON-EM-BREVE";
const LINK = `https://vyron.gg/convite/${CODE}`;

export function ReferralCode() {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const copiedTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(copiedTimer.current), []);

  const copy = async () => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(LINK);
      ok = true;
    } catch {
      const area = document.createElement("textarea");
      area.value = LINK;
      document.body.appendChild(area);
      area.select();
      try {
        ok = document.execCommand("copy");
      } catch {
        ok = false;
      }
      area.remove();
    }
    // Sem fingir sucesso: se não copiou, o botão diz e o link está logo abaixo.
    setCopyFailed(!ok);
    setCopied(ok);
    window.clearTimeout(copiedTimer.current);
    if (ok) copiedTimer.current = window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section className="flex flex-col items-center justify-center rounded-3xl border border-violet-400/20 bg-[radial-gradient(ellipse_at_top,_#2c1a4d,_transparent_70%)] bg-card/80 px-8 py-9 text-center">
      <p className="text-sm text-muted-foreground">Seu código de amigo</p>
      <p className="mt-3 font-mono rounded-2xl border border-violet-400/25 bg-black/20 px-5 py-3 text-4xl sm:text-5xl font-bold tracking-[0.15em] text-violet-100">
        {CODE}
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={copy}
          className="flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground transition hover:brightness-110"
        >
          {copied ? (
            <Check className="size-4" aria-hidden="true" />
          ) : (
            <Link2 className="size-4" aria-hidden="true" />
          )}
          {copied ? "Link copiado" : copyFailed ? "Não deu pra copiar" : "Copiar link de convite"}
        </button>
        <ToastButton
          message="Personalizar código"
          description="Em breve você escolhe o seu próprio código."
          className="flex items-center gap-2 rounded-xl border border-border px-5 py-3 text-sm font-bold hover:bg-secondary"
        >
          <Pencil className="size-4" aria-hidden="true" />
          Personalizar
        </ToastButton>
      </div>
      <p className="mt-5 max-w-sm rounded-xl bg-black/25 p-3 font-mono text-xs break-all text-muted-foreground">
        {LINK}
      </p>
      <p className="mt-2 text-xs text-muted-foreground">
        Link provisório — o seu código definitivo chega com a sua conta Vyron.
      </p>
      <p className="mt-5 max-w-md text-sm leading-relaxed text-foreground">
        Manda o link pra quem joga. Cada amigo te dá <b className="text-foreground">R$ 12,50</b> na
        hora e mais <b className="text-foreground">5%</b> do que ele comprar depois. Juntou{" "}
        <b className="text-foreground">R$ 50</b>, saca no PIX.
      </p>
      <span className="sr-only" aria-live="polite">
        {copied
          ? "Link copiado para a área de transferência"
          : copyFailed
            ? "Não deu pra copiar o link"
            : ""}
      </span>
    </section>
  );
}
