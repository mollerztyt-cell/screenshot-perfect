import { useEffect, useRef } from "react";

/**
 * Próximo índice do Tab preso no modal. `currentIndex` -1 (foco no
 * container ou vazado pra fora) entra pela ponta certa: Tab vai pro
 * primeiro focável, Shift+Tab pro último. Sem focável, null.
 */
export function nextTrapIndex(
  currentIndex: number,
  count: number,
  shiftKey: boolean,
): number | null {
  if (count <= 0) return null;
  if (currentIndex < 0 || currentIndex >= count) return shiftKey ? count - 1 : 0;
  return (currentIndex + (shiftKey ? -1 : 1) + count) % count;
}

// Mesmo seletor do modal Comfort, mais select/textarea/vídeo com
// controles (o tutorial do Multiplayer tem <video controls> focável).
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), video[controls], audio[controls], [contenteditable]:not([contenteditable="false"]), [tabindex]:not([tabindex="-1"])';

type UseModalFocusOptions = {
  /** Modal montado só quando aberto pode omitir (padrão: aberto). */
  open?: boolean;
  /** Esc fecha por aqui; omita se quem chama já trata o Esc. */
  onClose?: () => void;
  /**
   * Pra onde o foco volta ao fechar, quando quem abriu não é o elemento
   * focado na abertura (ex.: modal "pronto" logo depois de outro modal).
   * Sem isso, volta pra quem estava focado quando o modal abriu.
   */
  restoreTo?: { readonly current: HTMLElement | null };
};

/**
 * Focus-trap dos modais aria-modal, no padrão do ComfortUpsellModal:
 * ao abrir, foco vai pro container do diálogo (sem roubar de um
 * autoFocus de dentro, tipo a busca do Convidar); Tab/Shift+Tab
 * circulam dentro; Esc fecha via onClose; ao fechar, foco volta pra
 * quem abriu e o scroll da página destrava.
 *
 * Uso: const dialogRef = useModalFocus({ onClose }); e no elemento
 * role="dialog": ref={dialogRef} tabIndex={-1}. O diálogo precisa
 * desmontar ao fechar (render condicional), como os modais atuais.
 */
export function useModalFocus({ open = true, onClose, restoreTo }: UseModalFocusOptions = {}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  // Quem abriu se captura no render da abertura, antes do commit:
  // depois dele um autoFocus de dentro já trocou o activeElement e
  // o efeito não saberia mais pra quem devolver o foco.
  if (open && !wasOpenRef.current) {
    wasOpenRef.current = true;
    openerRef.current =
      typeof document !== "undefined" && document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
  } else if (!open) {
    wasOpenRef.current = false;
  }

  // onClose/restoreTo costumam vir inline do pai (mudam a cada render):
  // em ref pra o efeito rodar uma vez só por abertura.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const restoreToRef = useRef(restoreTo);
  restoreToRef.current = restoreTo;

  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // autoFocus de dentro (busca do Convidar, Cancelar da remoção)
    // já focou: não rouba pro container.
    if (dialog && !dialog.contains(document.activeElement)) dialog.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCloseRef.current?.();
        return;
      }
      if (event.key !== "Tab" || !dialog) return;
      // aria-modal sem prender o Tab deixa o foco vazar pra página atrás.
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      event.preventDefault();
      const next = nextTrapIndex(
        focusable.indexOf(document.activeElement as HTMLElement),
        focusable.length,
        event.shiftKey,
      );
      if (next === null) dialog.focus();
      else focusable[next]?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      // StrictMode desmonta e remonta o efeito com o diálogo ainda na
      // tela: devolver o foco aqui roubaria o autoFocus de dentro.
      if (dialog?.isConnected) return;
      const target = restoreToRef.current?.current ?? openerRef.current;
      if (target?.isConnected) target.focus();
    };
  }, [open]);

  return dialogRef;
}
