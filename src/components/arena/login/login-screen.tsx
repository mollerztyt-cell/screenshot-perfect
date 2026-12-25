import { useEffect, useRef, useState, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";
import { VYRON_VERSION } from "@/lib/settings";
import { betterEmail, enterWithEmail } from "./login-auth";
import { AuthError } from "./login-error";
import { CARD_COLORS, LoginStage, type StageHandle, type TvText } from "./login-stage";
import "./login-fonts.css";
import "./login.css";

const LAST_KEY = "vyron.login.last";
type LastCard = { email: string; name: string; color: string; since: string };

function readLast(): LastCard {
  const text = (value: unknown) => (typeof value === "string" ? value : "");
  try {
    const saved = JSON.parse(window.localStorage.getItem(LAST_KEY) ?? "{}") as Partial<LastCard>;
    return {
      email: text(saved.email),
      name: text(saved.name),
      color: CARD_COLORS.some((c) => c.id === saved.color) ? text(saved.color) : "roxo",
      since: text(saved.since),
    };
  } catch {
    return { email: "", name: "", color: "roxo", since: "" };
  }
}

const today = () =>
  new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" });

const looksLikeEmail = (value: string) => /^\S+@\S+\.\S{2,}$/.test(value);

type Problem = { text: string; fix?: string; admin?: boolean; buy?: boolean };

export default function LoginScreen({ onDone }: { onDone: () => void }) {
  const stage = useRef<StageHandle>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [last] = useState(readLast);
  const [email, setEmail] = useState(last.email);
  const [color, setColor] = useState(last.color);
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState<Problem | null>(null);
  const [tv, setTv] = useState<TvText | null>(null);
  /** Já avisou que o e-mail parece errado; se insistir, é esse mesmo. */
  const insisted = useRef("");

  const typed = email.trim();
  const known = Boolean(last.email) && typed.toLowerCase() === last.email.toLowerCase();
  const label = (known && last.name) || (typed.split("@")[0] ?? "");

  // Sem teclado na tela pulando no celular.
  useEffect(() => {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    inputRef.current?.focus();
  }, []);

  const fail = (problem: Problem) => {
    setError(problem);
    window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 0);
  };

  const edit = (value: string) => {
    setEmail(value);
    setError(null);
    if (!busy) setTv(null);
  };

  /** Encaixa o card, espera a resposta e abre a TV (ou devolve o card). */
  const withCard = async (work: Promise<string>) => {
    setBusy(true);
    setError(null);
    setTv({ big: "LENDO MEMORY CARD...", small: "NÃO TIRE O CARD DO CONSOLE" });
    // As duas coisas correm juntas: a animação não atrasa a entrada.
    const result = work.then(
      (name) => ({ name, problem: null }),
      (problem: unknown) => ({ name: null, problem }),
    );
    await stage.current?.insert();
    // Um instante lendo: resposta na hora parecia que o console nem olhou o card.
    await new Promise((resolve) => window.setTimeout(resolve, 450));
    const { name, problem } = await result;
    if (name !== null) {
      remember(name);
      setBusy(false);
      setLeaving(true);
      setTv({ big: `OLÁ, ${name.toLocaleUpperCase("pt-BR")}` });
      await stage.current?.enter();
      onDone();
      return;
    }
    const reason =
      problem instanceof AuthError ? problem : new AuthError("outro", "Não deu certo agora.");
    setTv(
      reason.problem === "rede"
        ? { big: "SEM SINAL", mood: "chuvisco" }
        : {
            big:
              reason.problem === "outro-pc"
                ? "CARD DE OUTRO PC"
                : reason.problem === "sem-acesso"
                  ? "MEMORY CARD VAZIO"
                  : "MEMORY CARD RECUSADO",
            mood: "erro",
          },
    );
    await stage.current?.eject();
    setBusy(false);
    fail({
      text: reason.message,
      admin: reason.problem === "admin",
      buy: reason.problem === "sem-acesso",
    });
  };

  const remember = (name: string) => {
    const card: LastCard = { email: typed, name, color, since: known ? last.since : today() };
    try {
      window.localStorage.setItem(LAST_KEY, JSON.stringify(card));
    } catch {
      /* sem storage: na próxima o card volta em branco */
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (busy || leaving) return;
    if (!looksLikeEmail(typed)) {
      return fail({ text: typed ? "Esse e-mail não parece certo." : "Escreva seu e-mail." });
    }
    const fix = known ? "" : betterEmail(typed);
    if (fix && insisted.current !== typed) {
      insisted.current = typed;
      return fail({ text: "Você quis dizer", fix });
    }
    void withCard(enterWithEmail(typed));
  };

  const invalid = error ? { "aria-invalid": true, "aria-describedby": "lg-erro" } : {};

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lg-title"
      data-pad-layer=""
      data-leaving={leaving || undefined}
      className="lg-screen"
    >
      <LoginStage
        ref={stage}
        label={label}
        note={label ? (known ? last.since : today()) : ""}
        color={color}
        tv={tv ?? { big: "INSIRA O MEMORY CARD" }}
        reading={busy}
        onCard={() => {
          const at = CARD_COLORS.findIndex((option) => option.id === color);
          setColor(CARD_COLORS[(at + 1) % CARD_COLORS.length]?.id ?? "roxo");
        }}
      />
      <div className="lg-side">
        <form className="lg-form" onSubmit={submit} noValidate aria-busy={busy}>
          <img
            className="lg-logo"
            src="/images/vyron-logo.svg"
            alt="Vyron"
            width={56}
            height={56}
          />
          <h1 id="lg-title">{last.email ? "Continue de onde parou" : "Entre no Vyron"}</h1>

          <div className="lg-field">
            <label htmlFor="lg-input">E-mail</label>
            <input
              ref={inputRef}
              id="lg-input"
              name="email"
              type="email"
              value={email}
              readOnly={busy}
              autoComplete="email"
              spellCheck={false}
              data-pad-first=""
              onChange={(event) => edit(event.target.value)}
              {...invalid}
            />
            {error && (
              <p role="alert" id="lg-erro" className="lg-error">
                {error.text}
                {error.fix && (
                  <>
                    {" "}
                    <button
                      type="button"
                      className="lg-link"
                      onClick={() => {
                        edit(error.fix ?? "");
                        inputRef.current?.focus();
                      }}
                    >
                      {error.fix}
                    </button>
                    ?
                  </>
                )}
                {error.buy && (
                  <>
                    {" "}
                    <a
                      href="/comprar"
                      className="lg-link"
                      onClick={() => {
                        try {
                          // O checkout já abre com o e-mail preenchido.
                          window.sessionStorage.setItem("vyron.checkout.email", typed);
                        } catch {
                          /* sem storage: digita de novo lá */
                        }
                      }}
                    >
                      Comprar o Vyron
                    </a>
                  </>
                )}
                {error.admin && (
                  <>
                    {" "}
                    <a href="/admin" className="lg-link">
                      Abrir o painel
                    </a>
                  </>
                )}
              </p>
            )}
          </div>

          <button type="submit" className="lg-main" disabled={leaving} aria-disabled={busy}>
            {busy && <LoaderCircle className="lg-spin" aria-hidden="true" />}
            {busy ? "Entrando..." : "Entrar"}
          </button>
        </form>
        <p className="lg-version">Vyron {VYRON_VERSION}</p>
      </div>
    </div>
  );
}
