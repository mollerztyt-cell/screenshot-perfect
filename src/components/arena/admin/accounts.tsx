import { useCallback, useEffect, useState } from "react";
import { Check, Copy, KeyRound, Search } from "lucide-react";
import { toast } from "sonner";
import { useProfileIdentity } from "@/lib/profile";
import { addManualAccount } from "@/lib/manual-account";
import { ADMIN_EMAIL, supabaseRest } from "@/lib/supabase";
import { ConfirmButton, Empty, Field, Switch, errorText, plain, when } from "./admin-shared";

const PRODUCTS = [
  { id: "vyron", title: "Vyron Legacy" },
  { id: "infinity", title: "Vyron Infinity" },
  { id: "comfort", title: "Comfort" },
  { id: "mobile", title: "Mobile" },
  { id: "vyron-steam", title: "Vyron Steam" },
  { id: "licenca", title: "Licença adicional" },
] as const;
const productTitle = (id: string) => PRODUCTS.find((item) => item.id === id)?.title ?? id;

const TERMS = [
  { days: 0, label: "Sem prazo" },
  { days: 7, label: "7 dias" },
  { days: 30, label: "30 dias" },
  { days: 365, label: "1 ano" },
] as const;
const DAY = 86_400_000;

type ProfileRow = {
  id: string;
  email: string | null;
  display_name: string | null;
  tag: string | null;
};
type EntitlementRow = {
  user_id: string;
  product_id: string;
  active: boolean;
  expires_at: string | null;
  source: string | null;
};
type PurchaseRow = {
  payment_id: string;
  product_id: string;
  customer_email: string | null;
  customer_name: string | null;
  payment_status: string | null;
  access_expires_at?: string | null;
};
type Account = {
  key: string;
  profile: ProfileRow | null;
  email: string;
  name: string;
  purchases: PurchaseRow[];
};
type LicenseKeyRow = {
  key: string;
  product_id: string;
  active: boolean;
  redeemed_by: string | null;
  created_at: string;
};

/** O dono tem tudo liberado no sync, sem linha de licença no banco. */
const isOwner = (email: string) => email.trim().toLowerCase() === ADMIN_EMAIL;

const valid = (row: EntitlementRow) =>
  row.active && (!row.expires_at || new Date(row.expires_at).getTime() > Date.now());

const isPaid = (row: PurchaseRow) => row.payment_status?.trim().toLowerCase() === "paid";
/** Compra antiga que ainda vale o Vyron Steam (mensalidade vencida não vale). */
const opensSteam = (row: PurchaseRow) =>
  isPaid(row) && (!row.access_expires_at || new Date(row.access_expires_at).getTime() > Date.now());

const BOUGHT = "payment_id,product_id,customer_email,customer_name,payment_status";
const readPurchases = () =>
  supabaseRest<PurchaseRow[]>(`vyron_purchases?select=${BOUGHT},access_expires_at`)
    .catch(() => supabaseRest<PurchaseRow[]>(`vyron_purchases?select=${BOUGHT}`))
    .catch(() => [] as PurchaseRow[]);

/** Sorteio seguro: chave de licença não pode ser adivinhada. */
const makeKey = () => {
  // Sem 0, O, 1 e I, que a pessoa confunde ao digitar. São 32 letras.
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const text = Array.from(bytes, (byte) => letters[byte % letters.length]).join("");
  return `VYRON-${text.match(/.{4}/g)?.join("-") ?? text}`;
};

export function Accounts({ remote, record }: { remote: boolean; record: (what: string) => void }) {
  return remote ? <RemoteAccounts record={record} /> : <ThisDevice />;
}

function RemoteAccounts({ record }: { record: (what: string) => void }) {
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [purchases, setPurchases] = useState<PurchaseRow[]>([]);
  const [rows, setRows] = useState<EntitlementRow[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const [days, setDays] = useState(0);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [people, licenses, bought] = await Promise.all([
        supabaseRest<ProfileRow[]>(
          "profiles?select=id,email,display_name,tag&order=created_at.desc",
        ),
        supabaseRest<EntitlementRow[]>("entitlements?select=*"),
        readPurchases(),
      ]);
      setProfiles(people);
      setPurchases(bought);
      setRows(licenses);
      setState("ready");
    } catch (error) {
      setState((now) => (now === "ready" ? now : "failed"));
      toast.error(errorText(error, "Não consegui ler as contas."));
    }
  }, []);
  useEffect(() => void load(), [load]);

  const nameOf = (person: ProfileRow) => person.display_name || person.email || "Sem nome";
  const byEmail = new Map<string, PurchaseRow[]>();
  for (const row of purchases) {
    const email = row.customer_email?.trim().toLowerCase();
    if (!email) continue;
    byEmail.set(email, [...(byEmail.get(email) ?? []), row]);
  }
  const accounts: Account[] = profiles.map((profile) => {
    const email = profile.email?.trim().toLowerCase() ?? "";
    return {
      key: profile.id,
      profile,
      email: profile.email ?? "",
      name: nameOf(profile),
      purchases: byEmail.get(email) ?? [],
    };
  });
  for (const [email, bought] of byEmail) {
    if (accounts.some((item) => item.email.trim().toLowerCase() === email)) continue;
    accounts.push({
      key: `purchase:${email}`,
      profile: null,
      email,
      name: bought.find((row) => row.customer_name)?.customer_name ?? email,
      purchases: bought,
    });
  }
  const term = plain(query).replace(/^#/, "");
  const visible = accounts.filter((item) =>
    plain(
      `${item.name} ${item.email} ${item.profile?.tag ?? ""} ${item.purchases
        .map(
          (row) =>
            `${row.customer_name ?? ""} Vyron Steam ${row.product_id} ${row.payment_status ?? ""}`,
        )
        .join(" ")}`,
    ).includes(term),
  );
  const account = visible.find((item) => item.key === picked) ?? visible[0];
  const person = account?.profile ?? null;
  const of = (userId: string) => rows.filter((row) => row.user_id === userId && valid(row));

  const setLicenses = async (target: ProfileRow, products: readonly string[], active: boolean) => {
    setBusy(true);
    try {
      await supabaseRest("entitlements", {
        method: "POST",
        body: products.map((product) => ({
          user_id: target.id,
          product_id: product,
          active,
          source: "admin",
          expires_at: active && days > 0 ? new Date(Date.now() + days * DAY).toISOString() : null,
        })),
        prefer: "resolution=merge-duplicates,return=minimal",
      });
      const what = products.length > 1 ? "Tudo" : productTitle(products[0] ?? "");
      const text = `${what} ${active ? "liberado pra" : "tirado de"} ${nameOf(target)}`;
      record(text);
      toast.success(text, { id: "vyron-admin" });
      await load();
    } catch (error) {
      toast.error(errorText(error, "Não consegui mudar a licença."));
    } finally {
      setBusy(false);
    }
  };

  if (state === "loading") return <p className="pn-none">Lendo as contas…</p>;
  if (state === "failed")
    return (
      <Empty title="Não consegui ler as contas">
        <button type="button" className="pn-button" onClick={() => void load()}>
          Tentar de novo
        </button>
      </Empty>
    );

  const active = person ? of(person.id) : [];
  const owner = account ? isOwner(account.email) : false;
  const steamByPurchase = account?.purchases.some(opensSteam) ?? false;
  const missing = owner
    ? []
    : PRODUCTS.filter(
        (item) =>
          !active.some((row) => row.product_id === item.id) &&
          !(item.id === "vyron-steam" && steamByPurchase),
      );
  return (
    <>
      <AddAccount
        onDone={async (id) => {
          await load();
          setPicked(id);
          setQuery("");
        }}
        record={record}
      />
      <div className="pn-split">
        <aside className="pn-list">
          <label className="pn-search">
            <Search className="size-5" aria-hidden="true" />
            <input
              value={query}
              aria-label="Buscar conta"
              placeholder={`Buscar em ${accounts.length} ${accounts.length === 1 ? "conta" : "contas"}`}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <ul>
            {visible.map((item) => {
              const paid = item.purchases.filter(opensSteam).length;
              const late = paid === 0 && item.purchases.some(isPaid);
              const licenses = item.profile ? of(item.profile.id) : [];
              const amount =
                licenses.length +
                (paid > 0 && !licenses.some((row) => row.product_id === "vyron-steam") ? 1 : 0);
              return (
                <li key={item.key}>
                  <button
                    type="button"
                    aria-current={item.key === account?.key ? "true" : undefined}
                    onClick={() => setPicked(item.key)}
                  >
                    <i aria-hidden="true">{item.name.charAt(0).toUpperCase()}</i>
                    <span>
                      <b>{item.name}</b>
                      <small>
                        {item.email}
                        {isOwner(item.email) ? (
                          " · Tudo liberado"
                        ) : (
                          <>
                            {paid > 0 ? ` · Vyron Steam${paid > 1 ? ` ×${paid}` : ""}` : ""}
                            {late ? " · Vyron Steam vencido" : ""}
                            {item.profile
                              ? amount === 0
                                ? " · Sem licença"
                                : ` · ${amount} de ${PRODUCTS.length}`
                              : " · Sem conta no app"}
                          </>
                        )}
                      </small>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {visible.length === 0 && (
            <p className="pn-none">
              {accounts.length === 0
                ? "Ninguém criou conta ainda."
                : `Nenhuma conta com “${query.trim()}”.`}
            </p>
          )}
        </aside>
        {account && (
          <section className="pn-detail">
            <header>
              <div>
                <h2>
                  {account.name}
                  {person?.tag && <small>#{person.tag}</small>}
                </h2>
                <p>{account.email || person?.id}</p>
              </div>
              <>
                <Field label="Liberar por">
                  {(id) => (
                    <select
                      id={id}
                      value={days}
                      disabled={!person || owner}
                      onChange={(event) => setDays(Number(event.target.value))}
                    >
                      {TERMS.map((item) => (
                        <option key={item.days} value={item.days}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  )}
                </Field>
                <button
                  type="button"
                  className="pn-button pn-button-main"
                  disabled={!person || busy || missing.length === 0}
                  onClick={() =>
                    person &&
                    void setLicenses(
                      person,
                      missing.map((item) => item.id),
                      true,
                    )
                  }
                >
                  Liberar tudo
                </button>
              </>
            </header>
            {!person && (
              <p className="mt-3 text-[15px] text-white/65">
                Cliente antigo, ainda sem conta no app: os botões liberam quando entrar com esse
                e-mail.
              </p>
            )}
            <>
              <ul className="pn-products" aria-busy={busy}>
                {PRODUCTS.map((product) => {
                  const row = active.find((item) => item.product_id === product.id);
                  const byPurchase = product.id === "vyron-steam" && steamByPurchase;
                  return (
                    <li key={product.id} data-on={owner || row || byPurchase ? "" : undefined}>
                      <Switch
                        checked={owner || Boolean(row) || byPurchase}
                        disabled={!person || owner}
                        onChange={(value) =>
                          person && void setLicenses(person, [product.id], value)
                        }
                      >
                        <b>{product.title}</b>
                        <small>
                          {owner
                            ? "Dono — tudo liberado"
                            : !row && byPurchase
                              ? "Comprado antes, liberado pelo e-mail"
                              : !row
                                ? "Não tem"
                                : `${row.expires_at ? `Até ${new Date(row.expires_at).toLocaleDateString("pt-BR")}` : "Sem prazo"}${
                                    row.source === "admin"
                                      ? ", liberado por você"
                                      : row.source === "compra"
                                        ? ", comprado"
                                        : ""
                                  }`}
                        </small>
                      </Switch>
                    </li>
                  );
                })}
              </ul>
              <FreePc key={account.key} person={person} name={account.name} record={record} />
            </>
            {account.purchases.length > 0 && (
              <div className="mt-5 border-t border-white/10 pt-5">
                <b className="block text-white">Compras anteriores</b>
                <ul className="mt-3 grid gap-2 text-[15px] text-white/65">
                  {account.purchases.map((row) => (
                    <li key={row.payment_id}>
                      <b className="text-white">Vyron Steam</b>
                      {row.customer_name ? ` · ${row.customer_name}` : ""} ·{" "}
                      {row.payment_status ?? "sem status"}
                      {opensSteam(row)
                        ? " · acesso liberado pelo e-mail"
                        : isPaid(row)
                          ? " · prazo vencido, sem acesso"
                          : ""}
                    </li>
                  ))}
                </ul>
                {!person && (
                  <p className="mt-3 text-[15px] text-white/65">
                    Ainda sem conta no app com esse e-mail.
                  </p>
                )}
              </div>
            )}
          </section>
        )}
      </div>
      <Keys record={record} />
    </>
  );
}

function AddAccount({
  onDone,
  record,
}: {
  onDone: (id: string) => Promise<void>;
  record: (what: string) => void;
}) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [picked, setPicked] = useState<string[]>(["vyron"]);
  const [term, setTerm] = useState(0);
  const [busy, setBusy] = useState(false);
  const add = async () => {
    setBusy(true);
    try {
      const { profile, created } = await addManualAccount({
        email,
        name,
        products: picked,
        days: term,
      });
      const text = created
        ? `Conta criada pra ${email.trim().toLowerCase()}`
        : `Produtos liberados pra ${email.trim().toLowerCase()}`;
      record(text);
      toast.success(`${text}. A pessoa entra só com o e-mail.`, { id: "vyron-admin" });
      setEmail("");
      setName("");
      await onDone(profile.id);
    } catch (error) {
      toast.error(errorText(error, "Não consegui adicionar a conta."));
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="pn-keys" style={{ marginTop: 0, paddingTop: 0, borderTop: 0 }}>
      <header>
        <div>
          <h2>Adicionar conta manualmente</h2>
          <p>E-mail novo cria a conta. Se já existe, só libera os produtos marcados.</p>
        </div>
      </header>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <Field label="E-mail">
          {(id) => (
            <input
              id={id}
              type="email"
              value={email}
              placeholder="pessoa@email.com"
              onChange={(e) => setEmail(e.target.value)}
            />
          )}
        </Field>
        <Field label="Nome">
          {(id) => (
            <input id={id} value={name} placeholder="Nome" onChange={(e) => setName(e.target.value)} />
          )}
        </Field>
        <Field label="Prazo">
          {(id) => (
            <select id={id} value={term} onChange={(e) => setTerm(Number(e.target.value))}>
              {TERMS.map((item) => (
                <option key={item.days} value={item.days}>
                  {item.label}
                </option>
              ))}
            </select>
          )}
        </Field>
        <button
          type="button"
          className="pn-button pn-button-main"
          disabled={busy || !email.trim()}
          onClick={() => void add()}
        >
          {busy ? "Adicionando…" : "Adicionar"}
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {PRODUCTS.map((product) => (
          <button
            key={product.id}
            type="button"
            className="pn-button"
            aria-pressed={picked.includes(product.id)}
            style={{ opacity: picked.includes(product.id) ? 1 : 0.45 }}
            onClick={() =>
              setPicked((now) =>
                now.includes(product.id)
                  ? now.filter((id) => id !== product.id)
                  : [...now, product.id],
              )
            }
          >
            {picked.includes(product.id) ? "✓ " : ""}
            {product.title}
          </button>
        ))}
      </div>
    </section>
  );
}

/** O e-mail fica preso à placa-mãe do primeiro PC. Trocou de PC: libera aqui. */
function FreePc({
  person,
  name,
  record,
}: {
  person: ProfileRow | null;
  name: string;
  record: (what: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const free = async () => {
    if (busy || !person) return;
    setBusy(true);
    try {
      await supabaseRest("rpc/liberar_pc", { method: "POST", body: { conta: person.id } });
      record(`PC liberado pra ${name}`);
      toast.success("PC liberado. O próximo que entrar com esse e-mail vira o dono.", {
        id: "vyron-admin",
      });
    } catch (error) {
      const missing = error instanceof Error && /could not find the function/i.test(error.message);
      toast.error(
        missing
          ? "Falta rodar o SQL da trava de PC no Supabase."
          : errorText(error, "Não consegui liberar o PC."),
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
      <p className="min-w-60 flex-1 text-[15px] leading-normal text-white/65">
        <b className="block text-white">Trava de PC</b>
        Este e-mail só abre no PC onde entrou primeiro. Se a pessoa trocou de computador, libere.
      </p>
      {person ? (
        <ConfirmButton
          className="pn-button pn-danger"
          sure="Liberar mesmo?"
          onConfirm={() => void free()}
        >
          {busy ? "Liberando…" : "Liberar PC"}
        </ConfirmButton>
      ) : (
        <button type="button" className="pn-button pn-danger" disabled>
          Liberar PC
        </button>
      )}
    </div>
  );
}

function Keys({ record }: { record: (what: string) => void }) {
  const [keys, setKeys] = useState<LicenseKeyRow[]>([]);
  const [product, setProduct] = useState<string>("comfort");
  const [amount, setAmount] = useState(1);
  const [copied, setCopied] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setKeys(
        await supabaseRest<LicenseKeyRow[]>(
          "license_keys?select=*&order=created_at.desc&limit=100",
        ),
      );
    } catch (error) {
      toast.error(errorText(error, "Não consegui ler as chaves."));
    }
  }, []);
  useEffect(() => void load(), [load]);

  const copy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      window.setTimeout(() => setCopied((now) => (now === id ? "" : now)), 1800);
    } catch {
      toast.error("O navegador não deixou copiar. Selecione a chave e copie.");
    }
  };
  const create = async () => {
    setBusy(true);
    try {
      const made = Array.from({ length: amount }, makeKey);
      await supabaseRest("license_keys", {
        method: "POST",
        body: made.map((key) => ({ key, product_id: product, active: true })),
        prefer: "return=minimal",
      });
      record(
        `${amount} ${amount === 1 ? "chave criada" : "chaves criadas"}: ${productTitle(product)}`,
      );
      await load();
    } catch (error) {
      toast.error(errorText(error, "Não consegui criar a chave."));
    } finally {
      setBusy(false);
    }
  };
  const setActive = async (item: LicenseKeyRow, active: boolean) => {
    try {
      await supabaseRest(`license_keys?key=eq.${encodeURIComponent(item.key)}`, {
        method: "PATCH",
        body: { active },
        prefer: "return=minimal",
      });
      record(`Chave ${active ? "ativada" : "cancelada"}: ${item.key}`);
      await load();
    } catch (error) {
      toast.error(errorText(error, "Não consegui mudar a chave."));
    }
  };
  const free = keys.filter((item) => item.active && !item.redeemed_by);

  return (
    <section className="pn-keys">
      <header>
        <div>
          <h2>Chaves de licença</h2>
          <p>Ficam guardadas no banco. A tela pra pessoa resgatar ainda não existe no app.</p>
        </div>
        <select
          aria-label="Produto da chave"
          value={product}
          onChange={(event) => setProduct(event.target.value)}
        >
          {PRODUCTS.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>
        <select
          aria-label="Quantas chaves"
          value={amount}
          onChange={(event) => setAmount(Number(event.target.value))}
        >
          {[1, 5, 10, 50].map((value) => (
            <option key={value} value={value}>
              {value} {value === 1 ? "chave" : "chaves"}
            </option>
          ))}
        </select>
        <button type="button" className="pn-button" disabled={busy} onClick={() => void create()}>
          <KeyRound className="size-4" aria-hidden="true" />
          Criar
        </button>
        {free.length > 1 && (
          <button
            type="button"
            className="pn-button"
            onClick={() => void copy(free.map((item) => item.key).join("\n"), "todas")}
          >
            {copied === "todas" ? <Check className="size-4" /> : <Copy className="size-4" />}
            {copied === "todas" ? "Copiadas" : `Copiar as ${free.length} livres`}
          </button>
        )}
      </header>
      {keys.length > 0 && (
        <ul>
          {keys.map((item) => (
            <li key={item.key} data-off={item.active ? undefined : ""}>
              <code>{item.key}</code>
              <span>{productTitle(item.product_id)}</span>
              <span>
                {!item.active ? "Cancelada" : item.redeemed_by ? "Resgatada" : "Livre"},{" "}
                {when(item.created_at)}
              </span>
              <button
                type="button"
                className="pn-icon"
                aria-label={`Copiar ${item.key}`}
                onClick={() => void copy(item.key, item.key)}
              >
                {copied === item.key ? <Check className="size-4" /> : <Copy className="size-4" />}
              </button>
              {!item.redeemed_by && (
                <button
                  type="button"
                  className="pn-link"
                  onClick={() => void setActive(item, !item.active)}
                >
                  {item.active ? "Cancelar" : "Reativar"}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const localKey = (id: string) => (id === "comfort" ? "vyron.comfortOwned" : `vyron.owned.${id}`);

/** Sem banco: liga e desliga os produtos só neste aparelho, pra testar. */
function ThisDevice() {
  const me = useProfileIdentity();
  const [owned, setOwned] = useState<Record<string, boolean>>({});
  const read = useCallback(() => {
    const next: Record<string, boolean> = {};
    for (const { id } of PRODUCTS) {
      try {
        next[id] = window.localStorage.getItem(localKey(id)) === "1";
      } catch {
        next[id] = false;
      }
    }
    setOwned(next);
  }, []);
  useEffect(read, [read]);
  const change = (id: string, value: boolean) => {
    try {
      if (value) window.localStorage.setItem(localKey(id), "1");
      else window.localStorage.removeItem(localKey(id));
    } catch {
      toast.error("O navegador não deixou guardar.");
    }
    window.dispatchEvent(new Event("vyron:owned-changed"));
    window.dispatchEvent(new Event("vyron:comfort-changed"));
    read();
  };
  return (
    <section className="pn-detail pn-alone">
      <header>
        <div>
          <h2>
            {me.name}
            <small>#{me.tag}</small>
          </h2>
          <p>
            Só este aparelho, pra você testar como fica com e sem cada produto. Com o Supabase
            ligado, aqui aparecem todas as contas.
          </p>
        </div>
      </header>
      <ul className="pn-products">
        {PRODUCTS.map((product) => (
          <li key={product.id} data-on={owned[product.id] ? "" : undefined}>
            <Switch
              checked={Boolean(owned[product.id])}
              onChange={(value) => change(product.id, value)}
            >
              <b>{product.title}</b>
              <small>{owned[product.id] ? "Liberado aqui" : "Não tem"}</small>
            </Switch>
          </li>
        ))}
      </ul>
    </section>
  );
}
