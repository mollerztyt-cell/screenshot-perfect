import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import {
  Clapperboard,
  Gamepad2,
  ImagePlus,
  KeyRound,
  LogOut,
  Megaphone,
  MessagesSquare,
  Radio,
} from "lucide-react";
import { toast } from "sonner";
import { Accounts } from "@/components/arena/admin/accounts";
import { digest } from "@/components/arena/login/login-machine";
import { errorText, type Save, type TabId } from "@/components/arena/admin/admin-shared";
import { BannerStudio } from "@/components/arena/admin/banner-studio";
import { Chats } from "@/components/arena/admin/chats";
import { GameCatalog } from "@/components/arena/admin/game-catalog";
import { OnAir, type LogEntry } from "@/components/arena/admin/on-air";
import { Notice, Videos } from "@/components/arena/admin/videos-notice";
import {
  getAdminContent,
  publishAdminContent,
  refreshAdminContent,
  setAdminContent,
  useAdminContent,
} from "@/lib/admin-content";
import { pageHead } from "@/lib/metadata";
import { playBpSound } from "@/lib/big-picture-sounds";
import {
  ADMIN_EMAIL,
  isAdminEmail,
  devAdminEnabled,
  enableDevAdmin,
  getValidSession,
  signInAdmin,
  signOutAdmin,
  supabaseConfigured,
  supabaseRest,
  verifyAdmin,
  type SupabaseSession,
} from "@/lib/supabase";
import "@/components/arena/steam/steam-fonts.css";
import "@/components/arena/admin/admin.css";

export const Route = createFileRoute("/admin")({
  component: AdminPage,
  head: () =>
    pageHead(
      "Painel admin",
      "Controle do Vyron: banners, jogos, licenças, chats, vídeos e avisos.",
    ),
});

const TABS = [
  { id: "geral", label: "No ar", icon: Radio },
  { id: "banners", label: "Banners", icon: ImagePlus },
  { id: "aviso", label: "Aviso", icon: Megaphone },
  { id: "jogos", label: "Jogos", icon: Gamepad2 },
  { id: "videos", label: "Vídeos", icon: Clapperboard },
  { id: "licencas", label: "Contas", icon: KeyRound },
  { id: "chats", label: "Chats", icon: MessagesSquare },
] as const satisfies readonly { id: TabId; label: string; icon: typeof Radio }[];

const LOG_KEY = "vyron.admin.log.v1";
const UNLOCK_KEY = "vyron.admin.unlocked.v1";

/** Senha manual do dono, conferida no banco (hash nunca sai de lá). */
async function verifyAdminPassword(password: string): Promise<boolean> {
  try {
    return (
      (await supabaseRest<boolean>("rpc/verificar_senha_admin", {
        method: "POST",
        body: { senha: password },
      })) === true
    );
  } catch {
    return false;
  }
}

function markUnlocked(userId: string) {
  try {
    window.sessionStorage.setItem(UNLOCK_KEY, userId);
  } catch {
    /* sem storage: pede de novo na próxima visita */
  }
}
const LOG_MAX = 20;
const UNDO_MS = 9000;

/** Volta na aba em que a pessoa estava, se ela foi ver o Vyron e voltou. */
let lastTab: TabId = "geral";

function readLog(): LogEntry[] {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(LOG_KEY) ?? "[]");
    if (!Array.isArray(saved)) return [];
    return saved.filter(
      (entry): entry is LogEntry =>
        Boolean(entry) &&
        typeof entry === "object" &&
        typeof (entry as LogEntry).what === "string" &&
        Number.isFinite((entry as LogEntry).at),
    );
  } catch {
    return [];
  }
}

function AdminPage() {
  const [checking, setChecking] = useState(true);
  const [session, setSession] = useState<SupabaseSession | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [dev, setDev] = useState(false);
  const [unlocked, setUnlocked] = useState(false);

  const check = useCallback(async () => {
    setDev(devAdminEnabled());
    const current = await getValidSession();
    setSession(current);
    setIsAdmin(current ? await verifyAdmin(current) : false);
    try {
      setUnlocked(Boolean(current) && window.sessionStorage.getItem(UNLOCK_KEY) === current?.user.id);
    } catch {
      setUnlocked(false);
    }
    setChecking(false);
  }, []);
  useEffect(() => void check(), [check]);
  // Entrou/saiu sem trocar de tela (menu da conta, outra aba): reconfere já.
  useEffect(() => {
    const again = () => void check();
    const other = (event: StorageEvent) => {
      if (event.key === "vyron.supabase.session" || event.key === null) again();
    };
    window.addEventListener("vyron:auth-changed", again);
    window.addEventListener("storage", other);
    return () => {
      window.removeEventListener("vyron:auth-changed", again);
      window.removeEventListener("storage", other);
    };
  }, [check]);

  if (checking) return <p className="pn-app pn-checking">Conferindo sua conta…</p>;
  if (!isAdmin && !dev) return <AdminLogin session={session} onDone={() => void check()} />;
  // Dono principal entra no Vyron só com o e-mail; a senha manual
  // separada é só dele, pedida aqui uma vez por sessão do navegador.
  // O outro admin abre com a sessão autenticada + admin_accounts.
  if (
    isAdmin &&
    session &&
    !unlocked &&
    session.user.email?.trim().toLowerCase() === ADMIN_EMAIL
  ) {
    return (
      <AdminPin
        onDone={() => {
          markUnlocked(session.user.id);
          setUnlocked(true);
        }}
      />
    );
  }
  return (
    <Panel
      session={isAdmin ? session : null}
      onLeave={() => {
        try {
          window.sessionStorage.removeItem(UNLOCK_KEY);
        } catch {
          /* sem storage */
        }
        void signOutAdmin().then(() => check());
      }}
    />
  );
}

function Panel({ session, onLeave }: { session: SupabaseSession | null; onLeave: () => void }) {
  const remote = Boolean(session);
  const content = useAdminContent();
  const [tab, setTab] = useState<TabId>(lastTab);
  const [log, setLog] = useState<LogEntry[]>([]);

  const go = (next: TabId) => {
    if (next === tab) return;
    playBpSound("section");
    lastTab = next;
    setTab(next);
    document.getElementById("conteudo")?.scrollTo({ top: 0 });
  };

  useEffect(() => {
    void refreshAdminContent(true);
    if (!remote) {
      setLog(readLog());
      return;
    }
    supabaseRest<{ action: string; created_at: string }[]>(
      `admin_audit?select=action,created_at&order=created_at.desc&limit=${LOG_MAX}`,
    )
      .then((rows) => setLog(rows.map((row) => ({ what: row.action, at: row.created_at }))))
      .catch(() => undefined);
  }, [remote]);

  const record = useCallback(
    (what: string) => {
      setLog((now) => {
        const next = [{ what, at: Date.now() }, ...now].slice(0, LOG_MAX);
        if (!remote) {
          try {
            window.localStorage.setItem(LOG_KEY, JSON.stringify(next));
          } catch {
            // Sem armazenamento: a lista vale só nesta visita.
          }
        }
        return next;
      });
      if (!remote) return;
      void supabaseRest("admin_audit", {
        method: "POST",
        body: [{ action: what }],
        prefer: "return=minimal",
      }).catch(() => undefined);
    },
    [remote],
  );

  const save = useCallback<Save>(
    async (change, what) => {
      const run = async (next: ReturnType<typeof change>, text: string, undoable: boolean) => {
        const before = getAdminContent();
        try {
          const where = await publishAdminContent(before, next);
          // Com o banco ligado, "local" quer dizer que a sessão caiu.
          if (remote && where === "local") throw new Error("Sua sessão caiu. Entre de novo.");
        } catch (error) {
          // Não foi pro ar: a tela volta a mostrar o que está valendo.
          setAdminContent(before);
          void refreshAdminContent(true);
          toast.error(errorText(error, "Não consegui salvar."), {
            id: "vyron-admin",
            description: "Nada mudou no Vyron.",
            duration: UNDO_MS,
          });
          return false;
        }
        record(text);
        toast.success(text, {
          // O botão Desfazer fecha o aviso dele: a resposta vem num outro.
          id: undoable ? "vyron-admin" : "vyron-admin-undo",
          description: remote ? "Já vale pra todo mundo." : "Vale só neste aparelho.",
          duration: undoable ? UNDO_MS : 3500,
          ...(undoable && {
            action: {
              label: "Desfazer",
              onClick: () => void run(before, `Desfeito: ${what}`, false),
            },
          }),
        });
        return true;
      };
      return run(change(getAdminContent()), what, true);
    },
    [record, remote],
  );

  return (
    <div className="pn-app pn-page">
      <header className="pn-top">
        <div>
          <h1>Painel admin</h1>
          <p>
            {remote
              ? `${session?.user.email ?? "Conta admin"}. O que você coloca no ar aparece pra todo mundo.`
              : "Modo de teste: o que você muda aqui vale só neste aparelho."}
          </p>
        </div>
        <button type="button" className="pn-button" onClick={onLeave}>
          <LogOut className="size-4" aria-hidden="true" />
          Sair do painel
        </button>
      </header>
      <nav aria-label="Seções do painel" className="pn-tabs">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-current={tab === id ? "page" : undefined}
            onClick={() => go(id)}
          >
            <Icon className="size-[18px]" aria-hidden="true" />
            {label}
          </button>
        ))}
      </nav>
      <div key={tab} className="pn-body">
        {tab === "geral" && <OnAir content={content} log={log} remote={remote} go={go} />}
        {tab === "banners" && <BannerStudio content={content} save={save} />}
        {tab === "aviso" && <Notice content={content} save={save} />}
        {tab === "jogos" && <GameCatalog content={content} save={save} />}
        {tab === "videos" && <Videos content={content} save={save} />}
        {tab === "licencas" && <Accounts remote={remote} record={record} />}
        {tab === "chats" && <Chats remote={remote} record={record} />}
      </div>
    </div>
  );
}

function AdminPin({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const enter = async () => {
    setBusy(true);
    setError("");
    try {
      if (!(await verifyAdminPassword(password))) {
        setError("Senha errada.");
        return;
      }
      onDone();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pn-app pn-login">
      <img src="/images/vyron-logo.svg" alt="" width={56} height={56} />
      <h1>Painel admin</h1>
      <p>Confirme sua senha pra abrir o painel.</p>
      <form
        className="pn-login-box"
        onSubmit={(event) => {
          event.preventDefault();
          void enter();
        }}
      >
        <div className="pn-field">
          <label htmlFor="admin-pin">Senha</label>
          <input
            id="admin-pin"
            type="password"
            autoComplete="current-password"
            value={password}
            required
            autoFocus
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        {error && (
          <p role="alert" className="pn-note">
            {error}
          </p>
        )}
        <button type="submit" className="pn-button pn-button-main" disabled={busy}>
          {busy ? "Conferindo…" : "Abrir painel"}
        </button>
      </form>
      <Link to="/" className="pn-link">
        Voltar ao Início
      </Link>
    </div>
  );
}

function AdminLogin({ session, onDone }: { session: SupabaseSession | null; onDone: () => void }) {
  const [email, setEmail] = useState(ADMIN_EMAIL ?? "");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const enter = async () => {
    setBusy(true);
    setError("");
    try {
      const alvo = email.trim().toLowerCase();
      // A senha do Auth de admin é a livre (entra no Vyron só com o
      // e-mail). A senha digitada só é a manual separada do dono
      // principal; pro outro admin vale a sessão + admin_accounts.
      const current = isAdminEmail(alvo)
        ? await signInAdmin(
            alvo,
            `Vy1!livre-${(await digest(`vyron-livre|${alvo}`)).slice(0, 40)}`,
          )
        : await signInAdmin(email, password);
      if (
        !(await verifyAdmin(current)) ||
        (alvo === ADMIN_EMAIL && !(await verifyAdminPassword(password)))
      ) {
        await signOutAdmin();
        setError(
          isAdminEmail(current.user.email)
            ? "Esse e-mail ainda não está ligado como admin no Supabase."
            : "Esta conta não é admin do Vyron.",
        );
        return;
      }
      markUnlocked(current.user.id);
      onDone();
    } catch (reason) {
      setError(errorText(reason, "Não consegui entrar."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pn-app pn-login">
      <img src="/images/vyron-logo.svg" alt="" width={56} height={56} />
      <h1>Painel admin</h1>
      <p>Só as contas admin entram aqui.</p>
      {session && (
        <p className="pn-note">
          {isAdminEmail(session.user.email)
            ? `Você está conectado como ${session.user.email}, mas o banco não confirmou essa conta como admin.`
            : `Você está conectado como ${session.user.email}, que não é uma conta admin.`}
        </p>
      )}
      {!supabaseConfigured ? (
        <div className="pn-login-box">
          <p>
            <b>O banco ainda não está ligado.</b> Sem ele, não dá pra entrar no app publicado. O
            passo a passo está em <code>docs/supabase-admin-schema.sql</code>.
          </p>
          {import.meta.env.DEV && (
            <button
              type="button"
              className="pn-button pn-button-main"
              onClick={() => {
                enableDevAdmin();
                onDone();
              }}
            >
              Abrir em modo de teste
            </button>
          )}
        </div>
      ) : (
        <form
          className="pn-login-box"
          onSubmit={(event) => {
            event.preventDefault();
            void enter();
          }}
        >
          <div className="pn-field">
            <label htmlFor="admin-email">E-mail</label>
            <input
              id="admin-email"
              type="email"
              autoComplete="username"
              value={email}
              required
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <div className="pn-field">
            <label htmlFor="admin-password">
              Senha{email.trim().toLowerCase() === ADMIN_EMAIL ? "" : " (só o dono principal)"}
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              value={password}
              required={email.trim().toLowerCase() === ADMIN_EMAIL}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
          {error && (
            <p role="alert" className="pn-note">
              {error}
            </p>
          )}
          <button type="submit" className="pn-button pn-button-main" disabled={busy}>
            {busy ? "Entrando…" : "Entrar"}
          </button>
        </form>
      )}
      <Link to="/" className="pn-link">
        Voltar ao Início
      </Link>
    </div>
  );
}
