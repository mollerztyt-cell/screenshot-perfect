import { useEffect, useRef, useState, type RefObject } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { BpKey, type BpGlyph } from "@/components/arena/big-picture/bp-cinema";
import {
  setFieldValue,
  startPadNavigation,
  type PadAction,
  type PadDirection,
  type PadNavigationHandle,
} from "@/components/arena/controller/pad-focus";
import type { PadKind } from "@/components/arena/controller/use-gamepads";
import { playBpSound } from "@/lib/big-picture-sounds";
import { cn } from "@/lib/utils";
import "./pad-navigation.css";

/**
 * Controle no app todo. Fica uma vez só no __root, fora do Big Picture.
 * Direcional anda, A escolhe, B volta, LB/RB trocam de aba, Y busca,
 * Start abre o Big Picture e o analógico direito rola a página.
 */

type PadInput = PadDirection | PadAction;
type Handler = RefObject<((input: PadInput) => void) | null>;
type TextField = HTMLInputElement | HTMLTextAreaElement;

const HINT_MS = 6000;

export function PadNavigation() {
  const navigate = useNavigate();
  const arrivedAt = useRouterState({
    select: (state) => (state.status === "idle" ? state.resolvedLocation?.pathname : undefined),
  });
  const ringRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<PadNavigationHandle | null>(null);
  const overlayRef: Handler = useRef(null);
  const searchNextRef = useRef(false);
  const lastPathRef = useRef<string | undefined>(undefined);
  const hintSeenRef = useRef(false);
  const [kind, setKind] = useState<PadKind>("xbox");
  const [active, setActive] = useState(false);
  const [testing, setTesting] = useState(false);
  const [hint, setHint] = useState(false);
  const [field, setField] = useState<TextField | null>(null);
  const [list, setList] = useState<HTMLSelectElement | null>(null);

  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;

  useEffect(() => {
    const ring = ringRef.current;
    if (!ring) return;
    const nav = startPadNavigation(ring, {
      onMode: (next, padKind) => {
        setActive(next);
        setKind(padKind);
        if (!next) {
          setField(null);
          setList(null);
        }
      },
      onTesting: setTesting,
      overlay: (input) => {
        if (!overlayRef.current) return false;
        overlayRef.current(input);
        return true;
      },
      type: setField,
      choose: setList,
      // Tela sem busca: leva pra dos Consoles, que procura em tudo.
      search: () => {
        searchNextRef.current = true;
        void navigateRef.current({ to: "/consoles" });
      },
      // Clique no próprio botão do menu: ele prepara a intro e o som.
      bigPicture: () =>
        document.querySelector<HTMLAnchorElement>('aside a[href="/big-picture"]')?.click(),
      play: playBpSound,
    });
    navRef.current = nav;
    return () => {
      nav.stop();
      navRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!arrivedAt || arrivedAt === lastPathRef.current) return;
    const first = lastPathRef.current === undefined;
    lastPathRef.current = arrivedAt;
    if (first) return;
    setField(null);
    setList(null);
    const search = searchNextRef.current ? document.getElementById("console-search") : null;
    searchNextRef.current = false;
    navRef.current?.arrive(search);
    if (search instanceof HTMLInputElement) setField(search);
  }, [arrivedAt]);

  // A legenda aparece na primeira vez que a pessoa pega o controle e some.
  useEffect(() => {
    if (!active || hintSeenRef.current) return;
    hintSeenRef.current = true;
    setHint(true);
    window.setTimeout(() => setHint(false), HINT_MS);
  }, [active]);

  return (
    <>
      <div ref={ringRef} aria-hidden="true" className="pad-ring" />
      {active && field && (
        <PadKeyboard
          key={field.id || field.name || field.placeholder}
          field={field}
          kind={kind}
          handler={overlayRef}
          onClose={(done) => {
            const isSearch = /search|busca|procur/i.test(
              `${field.type} ${field.id} ${field.placeholder}`,
            );
            setField(null);
            if (!done) return;
            if (field.form) field.form.requestSubmit();
            else if (isSearch) window.setTimeout(() => navRef.current?.step("down"), 60);
          }}
        />
      )}
      {active && list && (
        <PadChoices select={list} handler={overlayRef} onClose={() => setList(null)} />
      )}
      {active && !field && !list && (testing || hint) && (
        <div role="status" className="pad-hint">
          {testing ? (
            <Prompt kind={kind} glyphs={["back"]} label="Segure pra sair" />
          ) : (
            <>
              <Prompt kind={kind} glyphs={["select"]} label="Escolher" />
              <Prompt kind={kind} glyphs={["back"]} label="Voltar" />
              <Prompt kind={kind} glyphs={["prev", "next"]} label="Trocar de aba" />
              <Prompt kind={kind} glyphs={["search"]} label="Buscar" />
              <Prompt kind={kind} glyphs={["menu"]} label="Big Picture" />
            </>
          )}
        </div>
      )}
    </>
  );
}

function Prompt({ kind, glyphs, label }: { kind: PadKind; glyphs: BpGlyph[]; label: string }) {
  return (
    <span className="pad-prompt">
      {glyphs.map((glyph) => (
        <BpKey key={glyph} input={kind} glyph={glyph} />
      ))}
      {label}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Teclado na tela                                                      */
/* ------------------------------------------------------------------ */

const LETTERS = ["1234567890", "qwertyuiop", "asdfghjklç", "zxcvbnm,.-"];
const SYMBOLS = ["1234567890", "áâãàéêíóôõ", "úüç@#&_+/=", "!?:;'\"()*%"];

type Tool = "shift" | "symbols" | "space" | "erase" | "done";
const TOOLS: { id: Tool; label: string; span: number; glyph: BpGlyph }[] = [
  { id: "shift", label: "Maiúscula", span: 2, glyph: "prev" },
  { id: "symbols", label: "@ã!", span: 2, glyph: "next" },
  { id: "space", label: "Espaço", span: 2, glyph: "search" },
  { id: "erase", label: "Apagar", span: 2, glyph: "favorite" },
  { id: "done", label: "Pronto", span: 2, glyph: "menu" },
];
const TOOL_ROW = LETTERS.length;

/**
 * O foco de verdade continua no campo (janela aberta prende o foco e o
 * formulário não acha que a pessoa saiu dele); aqui só anda um cursor.
 */
function PadKeyboard({
  field,
  kind,
  handler,
  onClose,
}: {
  field: TextField;
  kind: PadKind;
  handler: Handler;
  onClose: (done: boolean) => void;
}) {
  const [cursor, setCursor] = useState({ row: 1, col: 0 });
  const [value, setValue] = useState(field.value);
  const [symbols, setSymbols] = useState(false);
  const [upper, setUpper] = useState(
    field.value === "" && field.type === "text" && !/busca|procur/i.test(field.placeholder),
  );
  // Campo na metade de baixo: o teclado abre em cima, pra não cobrir.
  const [onTop] = useState(() => field.getBoundingClientRect().bottom > window.innerHeight - 400);
  const rows = symbols ? SYMBOLS : LETTERS;

  function write(next: string) {
    const limited = field.maxLength > 0 ? next.slice(0, field.maxLength) : next;
    setFieldValue(field, limited);
    // O campo pode ter recusado ou arrumado o texto: mostra o que ficou.
    setValue(field.value);
  }
  function type(char: string) {
    if (field.type === "number" && !/\d/.test(char)) return;
    write(field.value + (upper ? char.toUpperCase() : char));
    if (upper) setUpper(false);
  }
  function press(tool: Tool) {
    if (tool === "shift") setUpper((on) => !on);
    else if (tool === "symbols") setSymbols((on) => !on);
    else if (tool === "space") type(" ");
    else if (tool === "erase") write([...field.value].slice(0, -1).join(""));
    else onClose(true);
  }

  useEffect(() => {
    handler.current = (input) => {
      if (!field.isConnected) return onClose(false);
      const { row, col } = cursor;
      const step = row === TOOL_ROW ? 2 : 1;
      if (input === "left") setCursor({ row, col: (col - step + 10) % 10 });
      else if (input === "right") setCursor({ row, col: (col + step) % 10 });
      else if (input === "up") setCursor({ row: (row + TOOL_ROW) % (TOOL_ROW + 1), col });
      else if (input === "down") setCursor({ row: (row + 1) % (TOOL_ROW + 1), col });
      else if (input === "select") {
        const char = rows[row]?.[col];
        if (char) type(char);
        else press(TOOLS[Math.floor(col / 2)]?.id ?? "done");
      } else if (input === "back") onClose(false);
      else press(TOOLS.find((tool) => tool.glyph === GLYPH_OF[input])?.id ?? "done");
      if (input === "back") playBpSound("back");
    };
    return () => {
      handler.current = null;
    };
  });

  const label = field.getAttribute("aria-label") ?? field.labels?.[0]?.innerText ?? "";
  return (
    <div className="pad-keyboard" data-top={onTop ? "" : undefined} aria-hidden="true">
      <p className="pad-keyboard-text">
        <span className={cn("truncate", !value && "text-white/45")}>
          {(field.type === "password" ? "•".repeat(value.length) : value) || field.placeholder || label || "Digite"}
        </span>
        {value && <span className="pad-keyboard-caret" />}
      </p>
      <div className="pad-keyboard-keys">
        {rows.map((row, rowIndex) =>
          [...row].map((char, colIndex) => (
            <span
              key={`${rowIndex}-${colIndex}`}
              data-pad-cursor={cursor.row === rowIndex && cursor.col === colIndex ? "" : undefined}
              className="pad-keyboard-key"
            >
              {upper ? char.toUpperCase() : char}
            </span>
          )),
        )}
        {TOOLS.map((tool, index) => (
          <span
            key={tool.id}
            data-pad-cursor={
              cursor.row === TOOL_ROW && Math.floor(cursor.col / 2) === index ? "" : undefined
            }
            data-on={
              (tool.id === "shift" && upper) || (tool.id === "symbols" && symbols) ? "" : undefined
            }
            className="pad-keyboard-key pad-keyboard-tool"
          >
            <BpKey input={kind} glyph={tool.glyph} />
            {tool.label}
          </span>
        ))}
      </div>
    </div>
  );
}

const GLYPH_OF: Partial<Record<PadInput, BpGlyph>> = {
  prevSection: "prev",
  nextSection: "next",
  search: "search",
  favorite: "favorite",
  menu: "menu",
};

/* ------------------------------------------------------------------ */
/* Lista de opções: a do sistema não obedece ao controle                 */
/* ------------------------------------------------------------------ */

function PadChoices({
  select,
  handler,
  onClose,
}: {
  select: HTMLSelectElement;
  handler: Handler;
  onClose: () => void;
}) {
  const options = [...select.options].filter((option) => !option.disabled && !option.hidden);
  const [index, setIndex] = useState(() =>
    Math.max(
      0,
      options.findIndex((option) => option.value === select.value),
    ),
  );
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    handler.current = (input) => {
      if (input === "up") setIndex((n) => Math.max(0, n - 1));
      else if (input === "down") setIndex((n) => Math.min(options.length - 1, n + 1));
      else if (input === "select" || input === "back") {
        const option = options[index];
        if (input === "select" && option && select.isConnected) setFieldValue(select, option.value);
        playBpSound(input);
        onClose();
      }
    };
    return () => {
      handler.current = null;
    };
  });
  useEffect(() => {
    listRef.current?.children[index]?.scrollIntoView({ block: "nearest" });
  }, [index]);

  return (
    <div className="pad-choices" aria-hidden="true">
      <ul ref={listRef}>
        {options.map((option, i) => (
          <li
            key={`${option.value}-${i}`}
            data-pad-cursor={i === index ? "" : undefined}
            data-on={option.value === select.value ? "" : undefined}
          >
            {option.text}
          </li>
        ))}
      </ul>
    </div>
  );
}
