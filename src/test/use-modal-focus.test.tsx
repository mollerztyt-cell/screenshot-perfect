import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { nextTrapIndex, useModalFocus } from "@/lib/use-modal-focus";

describe("nextTrapIndex", () => {
  it("avança e volta circulando nas pontas", () => {
    expect(nextTrapIndex(0, 3, false)).toBe(1);
    expect(nextTrapIndex(2, 3, false)).toBe(0);
    expect(nextTrapIndex(2, 3, true)).toBe(1);
    expect(nextTrapIndex(0, 3, true)).toBe(2);
  });

  it("foco fora da lista (container ou vazado) entra pela ponta certa", () => {
    expect(nextTrapIndex(-1, 3, false)).toBe(0);
    expect(nextTrapIndex(-1, 3, true)).toBe(2);
  });

  it("sem focável não há próximo", () => {
    expect(nextTrapIndex(-1, 0, false)).toBeNull();
    expect(nextTrapIndex(0, 0, true)).toBeNull();
  });

  it("um focável só fica nele", () => {
    expect(nextTrapIndex(0, 1, false)).toBe(0);
    expect(nextTrapIndex(0, 1, true)).toBe(0);
  });
});

function Modal({
  onClose,
  autoFocusInput = false,
}: {
  onClose: () => void;
  autoFocusInput?: boolean;
}) {
  const dialogRef = useModalFocus({ onClose });
  return (
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Teste" tabIndex={-1}>
      <button type="button">Fechar</button>
      {autoFocusInput && <input autoFocus aria-label="Busca" />}
      <button type="button">Confirmar</button>
    </div>
  );
}

function Harness({ autoFocusInput = false }: { autoFocusInput?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Abrir
      </button>
      {open && <Modal onClose={() => setOpen(false)} autoFocusInput={autoFocusInput} />}
    </>
  );
}

describe("useModalFocus", () => {
  it("abre focando o diálogo, prende o Tab, Esc fecha e devolve o foco", () => {
    render(<Harness />);
    const opener = screen.getByRole("button", { name: "Abrir" });
    opener.focus();
    fireEvent.click(opener);

    const dialog = screen.getByRole("dialog");
    expect(document.activeElement).toBe(dialog);
    expect(document.body.style.overflow).toBe("hidden");

    fireEvent.keyDown(window, { key: "Tab" });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Fechar" }));
    fireEvent.keyDown(window, { key: "Tab" });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Confirmar" }));
    // Na ponta, Tab circula em vez de vazar pra página.
    fireEvent.keyDown(window, { key: "Tab" });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Fechar" }));
    fireEvent.keyDown(window, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Confirmar" }));

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(opener);
    expect(document.body.style.overflow).toBe("");
  });

  it("não rouba o foco de um autoFocus de dentro, mas devolve pra quem abriu", () => {
    render(<Harness autoFocusInput />);
    const opener = screen.getByRole("button", { name: "Abrir" });
    opener.focus();
    fireEvent.click(opener);

    expect(document.activeElement).toBe(screen.getByLabelText("Busca"));

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it("sem onClose, Esc não quebra (quem chama trata)", () => {
    const onClose = vi.fn();
    function Bare() {
      const dialogRef = useModalFocus();
      return (
        <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Teste" tabIndex={-1}>
          <button type="button">Ok</button>
        </div>
      );
    }
    render(<Bare />);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeTruthy();
  });
});
