import { useEffect, useMemo, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Heart, Search, X } from "lucide-react";
import Image from "@/components/arena/image";
import { consoles } from "@/lib/data";
import { consoleLogos } from "@/lib/console-logos";
import { FIRST_CONSOLE_OPTIONS } from "@/lib/home";
import { cn } from "@/lib/utils";

/**
 * Cartão "Qual foi seu primeiro console?": ocupa o lugar da fileira
 * enquanto não há escolha. São 12 opções em ordem de época, só com a
 * logo grande, sem rolagem interna; "Foi outro" abre a lista completa
 * com busca. Ao escolher, a logo cresce por um instante e o cartão
 * vira a fileira "Do seu tempo" (quem troca é o bloco pai).
 */
export function FirstConsolePicker({
  onChoose,
  onSkip,
  focusHeading = false,
}: {
  onChoose: (consoleName: string) => void;
  onSkip: () => void;
  /** Só ao reabrir pelo botão: na abertura da página o foco não rouba a tela. */
  focusHeading?: boolean;
}) {
  const [choosing, setChoosing] = useState<string | null>(null);
  const [allOpen, setAllOpen] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (focusHeading) headingRef.current?.focus();
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const choose = (name: string, grow: boolean) => {
    if (choosing) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!grow || reduceMotion) {
      onChoose(name);
      return;
    }
    setChoosing(name);
    timerRef.current = window.setTimeout(() => onChoose(name), 280);
  };

  return (
    <section
      aria-labelledby="primeiro-console"
      className="rise-in relative overflow-hidden rounded-[22px] border border-white/10 bg-card/70 p-5 shadow-2xl backdrop-blur lg:p-6"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(560px 240px at 12% 0%, rgb(139 92 246 / 0.14), transparent 70%)",
        }}
      />
      <div className="relative flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-violet-300">
            <Heart className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2
              id="primeiro-console"
              ref={headingRef}
              tabIndex={-1}
              className="truncate text-2xl font-extrabold tracking-tight outline-none"
            >
              Qual foi seu primeiro console?
            </h2>
            <p className="truncate text-sm text-muted-foreground">
              Aquele que ficava ligado no seu quarto.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            aria-disabled={choosing ? true : undefined}
            onClick={() => {
              // Durante a animação de escolha nada mais abre/pula:
              // senão o timer troca a tela com a janela aberta.
              if (!choosing) setAllOpen(true);
            }}
            className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-bold text-white/80 transition-colors duration-200 hover:bg-white/5 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Foi outro
          </button>
          <button
            type="button"
            aria-disabled={choosing ? true : undefined}
            onClick={() => {
              if (!choosing) onSkip();
            }}
            className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-bold text-white/80 transition-colors duration-200 hover:bg-white/5 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Pular por agora
          </button>
        </div>
      </div>

      <div className="relative mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-4 xl:grid-cols-6">
        {FIRST_CONSOLE_OPTIONS.map((name) => {
          const logo = consoleLogos[name];
          const picked = choosing === name;
          return (
            <button
              key={name}
              type="button"
              onClick={() => choose(name, true)}
              aria-label={`Meu primeiro console foi ${name}`}
              aria-pressed={picked}
              className={cn(
                "flex h-[92px] items-center justify-center rounded-2xl border bg-white/[0.03] px-4 py-3 transition-[border-color,background-color] duration-200 ease-out hover:border-primary/60 hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none min-[1500px]:h-[104px]",
                picked ? "border-primary bg-primary/15" : "border-white/10",
                choosing && !picked && "opacity-45",
              )}
            >
              {logo ? (
                <Image
                  src={logo.src}
                  alt=""
                  width={220}
                  height={72}
                  loading="eager"
                  className={cn(
                    "max-h-16 w-auto max-w-full object-contain drop-shadow-[0_2px_10px_rgb(0_0_0/0.45)] transition-transform duration-300 ease-out motion-reduce:transition-none",
                    picked ? "scale-[1.22]" : "scale-100",
                  )}
                />
              ) : (
                <span
                  className={cn(
                    "text-lg font-extrabold tracking-wide transition-transform duration-300 ease-out motion-reduce:transition-none",
                    picked && "scale-[1.22]",
                  )}
                >
                  {name}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <ConsolePickerDialog
        open={allOpen}
        onOpenChange={setAllOpen}
        onChoose={(name) => choose(name, false)}
      />
    </section>
  );
}

/**
 * Janela "Foi outro": lista completa de consoles com busca. É a mesma
 * janela do cartão "Qual foi seu primeiro console?" e do selo
 * "Começou no <console>" do perfil, pra trocar ali mesmo.
 */
export function ConsolePickerDialog({
  open,
  onOpenChange,
  onChoose,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChoose: (consoleName: string) => void;
}) {
  const [query, setQuery] = useState("");

  // Reabrir a janela começa limpa, sem a busca da vez anterior.
  const handleOpenChange = (next: boolean) => {
    if (!next) setQuery("");
    onOpenChange(next);
  };

  const filtered = useMemo(() => {
    const q = query
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
    if (!q) return consoles;
    return consoles.filter((c) =>
      c.name
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .includes(q),
    );
  }, [query]);

  return (
      <Dialog.Root open={open} onOpenChange={handleOpenChange}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[80] bg-black/70 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-[81] flex max-h-[calc(100dvh-32px)] w-[min(760px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[24px] border border-white/10 bg-[#0d0b14] text-white shadow-2xl outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95">
            <div className="flex items-start justify-between gap-4 p-5 pb-3">
              <div>
                <Dialog.Title className="text-xl font-extrabold tracking-tight">
                  Foi outro console?
                </Dialog.Title>
                <Dialog.Description className="mt-1 text-sm text-muted-foreground">
                  Procure na lista completa e escolha o seu primeiro.
                </Dialog.Description>
              </div>
              <Dialog.Close
                aria-label="Fechar"
                className="flex size-9 shrink-0 items-center justify-center rounded-full border border-white/10 text-white/70 transition hover:bg-white/5 hover:text-white focus-visible:outline-2 focus-visible:outline-primary"
              >
                <X className="size-4" aria-hidden="true" />
              </Dialog.Close>
            </div>
            <div className="px-5">
              <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 focus-within:border-primary/60">
                <Search className="size-4 shrink-0 text-white/50" aria-hidden="true" />
                <span className="sr-only">Buscar console</span>
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar console…"
                  className="min-w-0 flex-1 bg-transparent text-sm font-semibold outline-none placeholder:text-white/40"
                />
              </label>
            </div>
            <div className="mt-3 min-h-0 flex-1 overflow-y-auto p-5 pt-2">
              {filtered.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  Nenhum console com esse nome.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {filtered.map((consoleOption) => {
                    const logo = consoleLogos[consoleOption.name];
                    return (
                      <button
                        key={consoleOption.name}
                        type="button"
                        onClick={() => {
                          handleOpenChange(false);
                          onChoose(consoleOption.name);
                        }}
                        aria-label={`Meu primeiro console foi ${consoleOption.name}`}
                        className="flex h-20 flex-col items-center justify-center gap-1.5 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2 transition-colors duration-200 hover:border-primary/60 hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        {logo ? (
                          <Image
                            src={logo.src}
                            alt=""
                            width={160}
                            height={40}
                            className="max-h-9 w-auto max-w-full object-contain"
                          />
                        ) : null}
                        <span className="max-w-full truncate text-xs font-bold text-white/80">
                          {consoleOption.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
  );
}
