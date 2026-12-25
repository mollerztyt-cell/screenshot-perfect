import { useRef, useState, type CSSProperties } from "react";
import { EyeOff, Plus, Search, Undo2 } from "lucide-react";
import Image from "@/components/arena/image";
import { ShatterLayer, playGlass, type ShatterHandle } from "@/components/arena/steam/game-shatter";
import type { AdminContent, CatalogOverride } from "@/lib/admin-content";
import { consoleLibraries, type Game } from "@/lib/data";
import {
  importGameFiles,
  matchGameFiles,
  normalizeTitle,
  parseGameFiles,
  type ParsedGameFile,
} from "@/lib/game-files";
import { ConfirmButton, Empty, Field, newId, plain, type Save } from "./admin-shared";
import { CONSOLES, useCatalog, useGameList } from "./game-picker";

type View = "catalogo" | "fora" | "seus";

const hide = (event: { currentTarget: HTMLImageElement }) => {
  event.currentTarget.style.visibility = "hidden";
};

/** O catálogo de verdade: clicou na capa, o jogo sai ou volta. */
export function GameCatalog({ content, save }: { content: AdminContent; save: Save }) {
  const rules = content.catalogOverrides;
  const [consoleKey, setConsoleKey] = useState(
    () => rules.find((rule) => rule.active)?.consoleKey ?? "PS5",
  );
  const [find, setFind] = useState("");
  const [query, setQuery] = useState("");
  const [view, setView] = useState<View>("catalogo");
  const [form, setForm] = useState<CatalogOverride | null>(null);
  const [importing, setImporting] = useState(false);
  const pieces = useRef<ShatterHandle>(null);

  const { games, ready, failed } = useCatalog(consoleKey, rules);
  const { found, shown, end } = useGameList(games, query, `${consoleKey}${view}`);
  const title = consoleLibraries[consoleKey]?.title ?? consoleKey;
  const here = rules.filter((rule) => rule.consoleKey === consoleKey);
  const gone = here.filter((rule) => rule.action === "hide" && rule.active);
  const mine = here.filter((rule) => rule.action === "add");
  const total = (key: string, action: "add" | "hide") =>
    rules.filter((rule) => rule.consoleKey === key && rule.action === action && rule.active).length;

  const write = (change: (rules: CatalogOverride[]) => CatalogOverride[], what: string) =>
    save((now) => ({ ...now, catalogOverrides: change(now.catalogOverrides) }), what);

  const takeOut = (game: Game, cover: HTMLElement) => {
    pieces.current?.shatter(cover, "#6d5bd0");
    playGlass(false);
    // Jogo que o painel pôs sai apagando a regra; o de fábrica ganha uma.
    const own = mine.find((rule) => `admin-${rule.id}` === game.id);
    void write((all) => {
      if (own) return all.map((rule) => (rule.id === own.id ? { ...rule, active: false } : rule));
      const same = (rule: CatalogOverride) =>
        rule.action === "hide" &&
        rule.consoleKey === consoleKey &&
        plain(rule.title) === plain(game.title);
      return [
        ...all.filter((rule) => !same(rule)),
        {
          id: newId(),
          consoleKey,
          action: "hide",
          title: game.title,
          // Guarda a capa pra lista dos que saíram ter rosto.
          coverUrl: game.cover,
          badge: game.badge,
          active: true,
        },
      ];
    }, `Fora do catálogo: ${game.title}`);
  };
  const bringBack = (rule: CatalogOverride) => {
    playGlass(true);
    void write(
      (all) => all.filter((item) => item.id !== rule.id),
      `De volta ao catálogo: ${rule.title}`,
    );
  };

  const term = plain(find);
  const consoles = CONSOLES.filter((item) => plain(`${item.title} ${item.key}`).includes(term));

  return (
    <div className="pn-games">
      <aside className="pn-consoles">
        <label className="pn-search">
          <Search className="size-5" aria-hidden="true" />
          <input
            value={find}
            aria-label="Buscar console"
            placeholder="Buscar console"
            onChange={(event) => setFind(event.target.value)}
          />
        </label>
        <ul>
          {consoles.map((item) => {
            const plus = total(item.key, "add");
            const minus = total(item.key, "hide");
            return (
              <li key={item.key}>
                <button
                  type="button"
                  aria-current={item.key === consoleKey ? "true" : undefined}
                  onClick={() => {
                    setConsoleKey(item.key);
                    setQuery("");
                    setForm(null);
                    setView("catalogo");
                  }}
                >
                  {item.title}
                  {plus > 0 && <small title="Adicionados">+{plus}</small>}
                  {minus > 0 && <small title="Fora do catálogo">−{minus}</small>}
                </button>
              </li>
            );
          })}
        </ul>
      </aside>

      <section className="pn-shelf">
        <header>
          <h2>{title}</h2>
          <div className="pn-views" role="group" aria-label="O que mostrar">
            <button
              type="button"
              aria-pressed={view === "catalogo"}
              onClick={() => setView("catalogo")}
            >
              No catálogo
            </button>
            <button type="button" aria-pressed={view === "fora"} onClick={() => setView("fora")}>
              Fora <small>{gone.length}</small>
            </button>
            <button type="button" aria-pressed={view === "seus"} onClick={() => setView("seus")}>
              Seus <small>{mine.length}</small>
            </button>
          </div>
          {view === "catalogo" && (
            <label className="pn-search">
              <Search className="size-5" aria-hidden="true" />
              <input
                value={query}
                aria-label="Buscar jogo"
                placeholder={ready ? `Buscar em ${games.length} jogos` : "Abrindo o catálogo"}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
          )}
        </header>

        <div className="pn-actions">
          <button
            type="button"
            className="pn-button"
            aria-expanded={importing}
            onClick={() => setImporting((now) => !now)}
          >
            Importar arquivos dos jogos
          </button>
        </div>
        {importing && (
          <ImportGameFiles
            consoleKey={consoleKey}
            consoleTitle={title}
            onClose={() => setImporting(false)}
          />
        )}

        {form && (
          <NewGame
            key={form.id}
            rule={form}
            consoleTitle={title}
            isNew={!rules.some((rule) => rule.id === form.id)}
            onCancel={() => setForm(null)}
            onSave={(rule) => {
              void write(
                (all) =>
                  all.some((item) => item.id === rule.id)
                    ? all.map((item) => (item.id === rule.id ? rule : item))
                    : [rule, ...all],
                `No catálogo: ${rule.title}`,
              ).then((ok) => ok && setForm(null));
            }}
          />
        )}

        {view === "catalogo" && (
          <ul className="pn-covers">
            {!query && !form && (
              <li>
                <button
                  type="button"
                  data-pad-first=""
                  className="pn-new"
                  onClick={() =>
                    setForm({
                      id: newId(),
                      consoleKey,
                      action: "add",
                      title: "",
                      coverUrl: "",
                      badge: "Grátis",
                      active: true,
                    })
                  }
                >
                  <Plus className="size-7" aria-hidden="true" />
                  Adicionar jogo
                </button>
              </li>
            )}
            {shown.map((game, index) => (
              <li key={`${game.id}-${index}`}>
                <button
                  type="button"
                  className="pn-cover"
                  data-own={game.id.startsWith("admin-") ? "" : undefined}
                  aria-label={`Tirar do catálogo: ${game.title}`}
                  onClick={(event) => takeOut(game, event.currentTarget)}
                >
                  <span>{game.title}</span>
                  <Image cover src={game.cover} alt="" draggable={false} onError={hide} />
                  <em>
                    <EyeOff className="size-4" aria-hidden="true" />
                    Tirar
                  </em>
                </button>
                <p>{game.title}</p>
              </li>
            ))}
          </ul>
        )}
        {view === "catalogo" && <div ref={end} />}
        {view === "catalogo" && ready && found.length === 0 && (
          <Empty title={failed ? "Esse catálogo não abriu" : `Nenhum “${query.trim()}”`}>
            <p>{failed ? "Escolha outro console e volte." : `Não achei em ${title}.`}</p>
          </Empty>
        )}

        {view === "fora" &&
          (gone.length === 0 ? (
            <Empty title="Nenhum jogo fora">
              <p>Em “No catálogo”, clique numa capa e o jogo some do Vyron pra todo mundo.</p>
            </Empty>
          ) : (
            <ul className="pn-covers" data-gone="">
              {gone.map((rule) => (
                <li key={rule.id}>
                  <button
                    type="button"
                    className="pn-cover"
                    aria-label={`Devolver ao catálogo: ${rule.title}`}
                    onClick={() => bringBack(rule)}
                  >
                    <span>{rule.title}</span>
                    {rule.coverUrl && (
                      <Image cover src={rule.coverUrl} alt="" draggable={false} onError={hide} />
                    )}
                    <em>
                      <Undo2 className="size-4" aria-hidden="true" />
                      Devolver
                    </em>
                  </button>
                  <p>{rule.title}</p>
                </li>
              ))}
            </ul>
          ))}

        {view === "seus" &&
          (mine.length === 0 ? (
            <Empty title="Você ainda não adicionou jogo aqui">
              <p>Os que você adicionar entram no começo da biblioteca desse console.</p>
            </Empty>
          ) : (
            <ul className="pn-mine">
              {mine.map((rule) => (
                <li key={rule.id} data-off={rule.active ? undefined : ""}>
                  <span className="pn-cover">
                    <Image cover src={rule.coverUrl} alt="" draggable={false} onError={hide} />
                  </span>
                  <div>
                    <b>{rule.title}</b>
                    <small>
                      {rule.badge === "Stars Pack" ? "Legacy ou Infinity" : rule.badge},{" "}
                      {rule.active ? "no catálogo" : "fora do catálogo"}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="pn-button"
                    onClick={() =>
                      void write(
                        (all) =>
                          all.map((item) =>
                            item.id === rule.id ? { ...item, active: !rule.active } : item,
                          ),
                        `${rule.active ? "Fora do catálogo" : "No catálogo"}: ${rule.title}`,
                      )
                    }
                  >
                    {rule.active ? "Tirar" : "Devolver"}
                  </button>
                  <button type="button" className="pn-button" onClick={() => setForm(rule)}>
                    Editar
                  </button>
                  <ConfirmButton
                    className="pn-button pn-danger"
                    sure="Apagar mesmo?"
                    onConfirm={() =>
                      void write(
                        (all) => all.filter((item) => item.id !== rule.id),
                        `Jogo apagado: ${rule.title}`,
                      )
                    }
                  >
                    Apagar
                  </ConfirmButton>
                </li>
              ))}
            </ul>
          ))}
      </section>
      <ShatterLayer ref={pieces} />
    </div>
  );
}

type ImportPreview = {
  matched: ParsedGameFile[];
  unmatched: ParsedGameFile[];
  problems: { line: number; message: string }[];
};

/**
 * Importação em massa dos arquivos: cola ou sobe CSV/lista, confere o
 * vínculo com o catálogo e só grava os que casaram. O caminho fica na
 * tabela game_files — quem baixa recebe URL assinada curta do servidor.
 */
function ImportGameFiles({
  consoleKey,
  consoleTitle,
  onClose,
}: {
  consoleKey: string;
  consoleTitle: string;
  onClose: () => void;
}) {
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [busy, setBusy] = useState("");
  const [done, setDone] = useState("");

  const check = async () => {
    setBusy("Conferindo com o catálogo…");
    setDone("");
    try {
      const parsed = parseGameFiles(text, consoleKey);
      const byConsole = new Map<string, ParsedGameFile[]>();
      const unknown: ParsedGameFile[] = [];
      for (const row of parsed.rows) {
        const found = CONSOLES.find(
          (item) =>
            normalizeTitle(item.key) === normalizeTitle(row.console) ||
            normalizeTitle(item.title) === normalizeTitle(row.console),
        );
        if (!found) { unknown.push(row); continue; }
        byConsole.set(found.key, [...(byConsole.get(found.key) ?? []), row]);
      }
      const matched: ParsedGameFile[] = [];
      const unmatched: ParsedGameFile[] = [...unknown];
      for (const [key, rows] of byConsole) {
        const games = (await consoleLibraries[key]?.load()) ?? [];
        const result = matchGameFiles(rows, games, key);
        matched.push(...result.matched);
        unmatched.push(...result.unmatched);
      }
      setPreview({ matched, unmatched, problems: parsed.problems });
    } finally {
      setBusy("");
    }
  };

  const send = async () => {
    if (!preview?.matched.length) return;
    setBusy("Gravando…");
    try {
      const total = await importGameFiles(preview.matched);
      setDone(`${total} arquivo(s) vinculado(s). Quem tem o plano já baixa.`);
      setPreview(null);
      setText("");
    } catch (error) {
      setDone(error instanceof Error ? error.message : "Não consegui gravar.");
    } finally {
      setBusy("");
    }
  };

  return (
    <section className="pn-import-files" aria-label="Importar arquivos dos jogos">
      <h3>Arquivos dos jogos</h3>
      <p>
        Cole um CSV (<code>console,titulo,caminho,sha256,tamanho</code>) ou uma lista{" "}
        <code>Nome do jogo | {consoleKey.toLowerCase()}/nome.zip</code>. Sem console na linha,
        vale {consoleTitle}. O arquivo fica no seu armazenamento; o app recebe link assinado
        curto depois de conferir o plano.
      </p>
      <textarea
        value={text}
        rows={7}
        spellCheck={false}
        placeholder={`console,titulo,caminho,sha256,tamanho\n${consoleKey},Nome do jogo,${consoleKey.toLowerCase()}/nome-do-jogo.zip,,4.1 GB`}
        onChange={(event) => { setText(event.target.value); setPreview(null); }}
      />
      <div className="pn-actions">
        <label className="pn-button">
          Subir CSV
          <input
            type="file"
            accept=".csv,.txt,.tsv,text/csv,text/plain"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void file.text().then((content) => { setText(content); setPreview(null); });
            }}
          />
        </label>
        <button type="button" className="pn-button" disabled={!text.trim() || Boolean(busy)} onClick={() => void check()}>
          Conferir vínculo
        </button>
        <button
          type="button"
          className="pn-button pn-button-main"
          disabled={!preview?.matched.length || Boolean(busy)}
          onClick={() => void send()}
        >
          Importar {preview ? preview.matched.length : ""} vinculado(s)
        </button>
        <button type="button" className="pn-button" onClick={onClose}>Fechar</button>
      </div>
      {busy && <p role="status">{busy}</p>}
      {done && <p role="status">{done}</p>}
      {preview && (
        <div role="status">
          <p>
            <b>{preview.matched.length}</b> vinculado(s) ao catálogo
            {preview.unmatched.length > 0 && <> · <b>{preview.unmatched.length}</b> sem jogo igual no catálogo</>}
            {preview.problems.length > 0 && <> · <b>{preview.problems.length}</b> linha(s) com problema</>}
          </p>
          {preview.unmatched.slice(0, 12).map((row) => (
            <p key={`u-${row.line}`}>Linha {row.line}: {row.console} · {row.title || row.game_id} — não achei esse nome.</p>
          ))}
          {preview.problems.slice(0, 12).map((problem) => (
            <p key={`p-${problem.line}`}>Linha {problem.line}: {problem.message}.</p>
          ))}
        </div>
      )}
    </section>
  );
}

function NewGame({
  rule,
  consoleTitle,
  isNew,
  onSave,
  onCancel,
}: {
  rule: CatalogOverride;
  consoleTitle: string;
  isNew: boolean;
  onSave: (rule: CatalogOverride) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState(rule);
  const [bad, setBad] = useState("");
  const cover = draft.coverUrl.trim();
  return (
    <form
      className="pn-new-game"
      onSubmit={(event) => {
        event.preventDefault();
        if (draft.title.trim() && cover)
          onSave({ ...draft, title: draft.title.trim(), coverUrl: cover, downloadUrl: draft.downloadUrl?.trim() || undefined });
      }}
    >
      <span className="pn-cover" style={{ "--ad-cover": "150px" } as CSSProperties}>
        <span>{draft.title || "A capa aparece aqui"}</span>
        {cover && cover !== bad && (
          <Image key={cover} cover src={cover} alt="" onError={() => setBad(cover)} />
        )}
      </span>
      <div>
        <h3>{isNew ? `Jogo novo em ${consoleTitle}` : "Editar jogo"}</h3>
        <Field label="Nome do jogo">
          {(id) => (
            <input
              id={id}
              autoFocus
              value={draft.title}
              onChange={(event) => setDraft({ ...draft, title: event.target.value })}
            />
          )}
        </Field>
        <div className="pn-row">
          <Field
            label="Link da capa"
            hint={
              cover && cover === bad ? "Essa imagem não abriu. Confira o link." : "Imagem em pé."
            }
          >
            {(id, hint) => (
              <input
                id={id}
                aria-describedby={hint}
                value={draft.coverUrl}
                placeholder="https://"
                inputMode="url"
                spellCheck={false}
                onChange={(event) => setDraft({ ...draft, coverUrl: event.target.value })}
              />
            )}
          </Field>
          <Field label="Selo">
            {(id) => (
              <select
                id={id}
                value={draft.badge}
                onChange={(event) =>
                  setDraft({ ...draft, badge: event.target.value as CatalogOverride["badge"] })
                }
              >
                <option>Grátis</option>
                <option value="Stars Pack">Legacy ou Infinity</option>
              </select>
            )}
          </Field>
        </div>
        <Field label="Link de download" hint="Arquivo direto (.zip) no armazenamento do Vyron. Sem link, o jogo não baixa.">
          {(id, hint) => (
            <input
              id={id}
              aria-describedby={hint}
              value={draft.downloadUrl ?? ""}
              placeholder="https://.../jogo.zip"
              inputMode="url"
              spellCheck={false}
              onChange={(event) => setDraft({ ...draft, downloadUrl: event.target.value })}
            />
          )}
        </Field>
        <div className="pn-actions">
          <button
            type="submit"
            className="pn-button pn-button-main"
            disabled={!draft.title.trim() || !cover}
          >
            {isNew ? "Colocar no catálogo" : "Salvar"}
          </button>
          <button type="button" className="pn-button" onClick={onCancel}>
            Cancelar
          </button>
        </div>
      </div>
    </form>
  );
}
