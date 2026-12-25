import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, Copy, LoaderCircle } from "lucide-react";
import { syncEntitlementsToLocal } from "@/lib/admin-content";
import { useComfort } from "@/lib/comfort";
import { getStoredSession } from "@/lib/supabase";
import { RETURN_KEY } from "../access/access";
import { PlanPicker } from "../access/plan-picker";
import { isPlan, type PlanId } from "../access/plans";
import { betterEmail } from "../login/login-auth";
import { playLoginSound } from "../login/login-sounds";
import {
  createOrder,
  demoOrder,
  isOffer,
  money,
  NoVyron,
  OFFERS,
  PriceChanged,
  readOffer,
  readStatus,
  receiverOf,
  type Offer,
  type OfferId,
  type Order,
} from "./checkout-api";
import { CARD_ART } from "./checkout-art";
import { QrCode } from "./checkout-qr";
import "../login/login-fonts.css";
import "./checkout.css";

/** Link do instalador do Vyron. Vazio: a tela final manda abrir o app. */
const DOWNLOAD_URL = "";

const ORDER_KEY = "vyron.checkout.pedido";
/** O e-mail veio de outra tela (a de entrada, por exemplo). */
const EMAIL_KEY = "vyron.checkout.email";

const looksLikeEmail = (value: string) => /^\S+@\S+\.\S{2,}$/.test(value);

/** Pix gerado e ainda valendo: fechar a página não perde a compra. */
function savedOrder(id: OfferId): Order | null {
  try {
    const order = JSON.parse(window.localStorage.getItem(ORDER_KEY) ?? "null") as Order | null;
    return order && isOffer(order.offer) && order.offer === id && order.expires > Date.now()
      ? order
      : null;
  } catch {
    return null;
  }
}

function keepOrder(order: Order | null) {
  try {
    if (order) window.localStorage.setItem(ORDER_KEY, JSON.stringify(order));
    else window.localStorage.removeItem(ORDER_KEY);
  } catch {
    /* sem storage: só não volta sozinho se fechar a página */
  }
}

function knownEmail(): string {
  try {
    const passed = window.sessionStorage.getItem(EMAIL_KEY);
    return passed ?? getStoredSession()?.user.email ?? "";
  } catch {
    return "";
  }
}

/** Veio do botão de um jogo: depois de pagar, volta pra ele. */
function gameToReturn(): string {
  try {
    const path = window.sessionStorage.getItem(RETURN_KEY) ?? "";
    return path.startsWith("/consoles?") ? path : "";
  } catch {
    return "";
  }
}

function passEmail(email: string) {
  try {
    window.sessionStorage.setItem(EMAIL_KEY, email);
  } catch {
    /* sem storage: digita de novo */
  }
}

/** Avisa o pixel de anúncio, se o site tiver um. */
function track(event: "InitiateCheckout" | "Purchase", cents: number) {
  const { fbq } = window as { fbq?: (...args: unknown[]) => void };
  fbq?.("track", event, { value: cents / 100, currency: "BRL" });
}

type Problem = { text: string; fix?: string; noVyron?: boolean };
type Step = "dados" | "pix" | "vencido" | "pago";

export function CheckoutPage({
  product,
  source,
  demo,
  gift = false,
  combo = false,
  onPlan,
}: {
  product: OfferId;
  source: string;
  demo: boolean;
  /** Pra outra pessoa: o e-mail é o dela. */
  gift?: boolean;
  /** Veio do "Quero os dois" da Loja. */
  combo?: boolean;
  /** Trocou entre Legacy e Infinity. */
  onPlan: (plan: PlanId) => void;
}) {
  const [offer, setOffer] = useState<Offer>(OFFERS[product]);
  const [step, setStep] = useState<Step>("dados");
  const [email, setEmail] = useState("");
  const [extra, setExtra] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Problem | null>(null);
  const [away, setAway] = useState(false);
  const [inApp, setInApp] = useState(false);
  const ownsComfort = useComfort();
  const pageRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const buyRef = useRef<HTMLButtonElement>(null);
  const insisted = useRef("");

  const typed = email.trim();
  // Já tem o Comfort nesta conta: não oferece de novo.
  const mine = getStoredSession()?.user.email?.toLowerCase() === typed.toLowerCase();
  const bump = gift || (mine && ownsComfort) ? null : offer.extra;
  const wantsExtra = extra && bump !== null;
  const total = offer.price + (wantsExtra && bump ? bump.price : 0);
  const name = (order?.email ?? typed).split("@")[0] ?? "";
  // Estes entram numa conta que já existe; os outros abrem a conta.
  const upgrade = ["comfort", "mobile", "infinity-upgrade"].includes(offer.id);

  // O que já se sabe: Pix aberto, e-mail e o preço de verdade.
  useEffect(() => {
    let alive = true;
    const open = demo ? null : savedOrder(product);
    setInApp(getStoredSession() !== null);
    setOffer(OFFERS[product]);
    setOrder(open);
    setStep(open ? "pix" : "dados");
    setExtra((now) => open?.extra ?? (combo || now));
    setEmail((now) => open?.email || now || (gift ? "" : knownEmail()));
    readOffer(product).then(
      (fresh) => alive && setOffer(fresh),
      () => undefined, // sem o banco, vale o preço do site; a cobrança confere de novo
    );
    return () => {
      alive = false;
    };
  }, [product, demo, gift, combo]);

  // No celular, o botão de comprar acompanha quem desceu a página.
  useEffect(() => {
    const button = buyRef.current;
    if (step !== "dados" || !button) return;
    const watch = new IntersectionObserver(
      ([entry]) => setAway((entry?.intersectionRatio ?? 0) < 0.6),
      { threshold: [0, 0.6] },
    );
    watch.observe(button);
    return () => watch.disconnect();
  }, [step]);

  const finish = (paid: Order) => {
    setStep("pago");
    keepOrder(null);
    playLoginSound("encaixa");
    window.setTimeout(() => playLoginSound("abre"), 260);
    if (demo) return;
    track("Purchase", paid.total);
    void syncEntitlementsToLocal();
    // O próximo a entrar neste PC é quem comprou, menos no presente.
    if (gift || getStoredSession()) return;
    try {
      window.localStorage.setItem(
        "vyron.login.last",
        JSON.stringify({ email: paid.email, name: "", color: "roxo", since: "" }),
      );
    } catch {
      /* sem storage: a pessoa digita o e-mail na entrada */
    }
  };

  // Pix na tela: confere sozinho, e na hora em que a pessoa volta do banco.
  useEffect(() => {
    if (step !== "pix" || !order) return;
    let alive = true;
    let timer = 0;
    const started = Date.now();
    const look = async () => {
      window.clearTimeout(timer);
      try {
        const status = demo
          ? Date.now() - started > 9000
            ? "pago"
            : "aguardando"
          : await readStatus(order.id);
        if (!alive) return;
        if (status === "pago") return finish(order);
        // Só vence depois de conferir: dá tempo de quem pagou no último segundo.
        if (status !== "aguardando" || Date.now() > order.expires) {
          keepOrder(null);
          setStep("vencido");
          return;
        }
      } catch {
        /* caiu a internet: tenta de novo no próximo */
      }
      if (alive) timer = window.setTimeout(look, Date.now() - started < 180_000 ? 3000 : 6000);
    };
    const back = () => {
      if (document.visibilityState === "visible") void look();
    };
    timer = window.setTimeout(look, 2500);
    document.addEventListener("visibilitychange", back);
    return () => {
      alive = false;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", back);
    };
    // finish só usa o pedido e a demonstração, que já estão na lista.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, order, demo]);

  // Trocou de passo: começa do alto, com o próximo botão já na mão.
  useEffect(() => {
    if (step === "dados") return;
    pageRef.current?.scrollTo({ top: 0 });
    pageRef.current
      ?.querySelector<HTMLElement>(":is(.ck-pay, .ck-late, .ck-done) .ck-buy")
      ?.focus({ preventScroll: true });
  }, [step]);

  const fail = (problem: Problem) => {
    setError(problem);
    inputRef.current?.focus();
  };

  const buy = async () => {
    if (busy) return;
    if (!looksLikeEmail(typed)) {
      return fail({ text: typed ? "Esse e-mail não parece certo." : "Escreva seu e-mail." });
    }
    const fix = betterEmail(typed);
    if (fix && insisted.current !== typed) {
      insisted.current = typed;
      return fail({ text: "Você quis dizer", fix });
    }
    setBusy(true);
    setError(null);
    try {
      const next = demo
        ? await new Promise<Order>((done) =>
            window.setTimeout(() => done(demoOrder(offer.id, wantsExtra, typed, total)), 900),
          )
        : await createOrder({ offer: offer.id, extra: wantsExtra, email: typed, total, source });
      if (!demo) {
        keepOrder(next);
        track("InitiateCheckout", next.total);
      }
      setOrder(next);
      setStep("pix");
    } catch (problem) {
      if (problem instanceof PriceChanged) setOffer(problem.offer);
      setError({
        text: problem instanceof Error ? problem.message : "Tente de novo.",
        noVyron: problem instanceof NoVyron,
      });
    } finally {
      setBusy(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void buy();
  };

  const restart = () => {
    keepOrder(null);
    setOrder(null);
    setStep("dados");
    setError(null);
  };

  return (
    <div ref={pageRef} className="ck" data-step={step}>
      {demo && <p className="ck-demo">Demonstração: este Pix não cobra nem libera nada.</p>}
      <header className="ck-top">
        <img src="/images/vyron-logo.svg" alt="" width={34} height={34} />
        <img src="/images/vyron-nome.svg" alt="Vyron" width={1454} height={237} />
        {/* Abriu de dentro do Vyron: no app não existe botão de voltar. */}
        {inApp && step !== "pago" && (
          <button
            type="button"
            className="ck-back"
            onClick={() =>
              window.history.length > 1 ? window.history.back() : window.location.assign("/")
            }
          >
            Voltar
          </button>
        )}
      </header>

      <main className="ck-main">
        <section className="ck-offer">
          {step === "pago" ? (
            <Done order={order} offer={offer} upgrade={upgrade} gift={gift} />
          ) : (
            <div className="ck-pitch">
              <h1>{offer.headline}</h1>
              <p className="ck-price">
                <b>{money(offer.price)}</b> uma vez só
              </p>
            </div>
          )}
          <Card name={name} done={step === "pago"} />
          {step !== "pago" && (
            <ul className="ck-points">
              {offer.points.map((point) => (
                <li key={point}>
                  <Check aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="ck-side" aria-label="Pagamento">
          {step === "dados" && (
            <form className="ck-form" onSubmit={submit} noValidate aria-busy={busy}>
              {isPlan(product) && (
                <div className="ck-plans">
                  <PlanPicker name="ck-plano" plan={product} onPick={onPlan} disabled={busy} />
                  {product === "infinity" && !gift && (
                    <p>
                      Já tem o Legacy?{" "}
                      <a href="/comprar?produto=infinity-upgrade">Pague só a diferença</a>
                    </p>
                  )}
                </div>
              )}
              <div className="ck-field">
                <label htmlFor="ck-email">
                  {gift
                    ? "E-mail de quem vai ganhar"
                    : upgrade
                      ? "E-mail que você usa no Vyron"
                      : "Seu e-mail"}
                </label>
                <input
                  ref={inputRef}
                  id="ck-email"
                  type="email"
                  name="email"
                  inputMode="email"
                  autoComplete="email"
                  spellCheck={false}
                  value={email}
                  readOnly={busy}
                  data-pad-first=""
                  aria-describedby={error ? "ck-erro" : "ck-dica"}
                  aria-invalid={error ? true : undefined}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setError(null);
                  }}
                />
                {error ? (
                  <p role="alert" id="ck-erro" className="ck-error">
                    {error.text}
                    {error.fix && (
                      <>
                        {" "}
                        <button
                          type="button"
                          onClick={() => {
                            setEmail(error.fix ?? "");
                            setError(null);
                            inputRef.current?.focus();
                          }}
                        >
                          {error.fix}
                        </button>
                        ?
                      </>
                    )}
                    {error.noVyron && (
                      <>
                        {" "}
                        Confira se é o mesmo que você usa pra entrar ou{" "}
                        <a
                          href={source ? `/comprar?src=${encodeURIComponent(source)}` : "/comprar"}
                          onClick={() => passEmail(typed)}
                        >
                          compre o Vyron
                        </a>
                        .
                      </>
                    )}
                  </p>
                ) : (
                  <p id="ck-dica">
                    {gift
                      ? "É com ele que a pessoa entra no Vyron. Confira antes de pagar."
                      : upgrade
                        ? "A compra entra nessa conta."
                        : "É com ele que você entra no Vyron. Confira antes de pagar."}
                  </p>
                )}
              </div>

              {bump && (
                <label className="ck-extra" data-on={extra || undefined}>
                  <input
                    type="checkbox"
                    checked={extra}
                    disabled={busy}
                    onChange={(event) => setExtra(event.target.checked)}
                  />
                  <span>
                    <b>Quero o {bump.title} junto</b>
                    <small>{bump.text}</small>
                  </span>
                  <strong>+ {money(bump.price)}</strong>
                </label>
              )}

              <button ref={buyRef} type="submit" className="ck-buy" aria-disabled={busy}>
                {busy && <LoaderCircle className="ck-spin" aria-hidden="true" />}
                {busy ? "Gerando seu Pix..." : `Pagar ${money(total)} no Pix`}
              </button>
              <p className="ck-calm">
                Pagamento pelo Mercado Pago. Não pedimos CPF nem cartão.
                {!upgrade && " Vale pra 1 PC com Windows."}
              </p>
            </form>
          )}

          {(step === "pix" || step === "pago") && order && (
            <Pix order={order} offer={offer} paid={step === "pago"} onRestart={restart} />
          )}

          {step === "vencido" && (
            <div className="ck-late">
              <h2>Esse Pix venceu</h2>
              <p>Nada foi cobrado. Gere outro pra continuar.</p>
              <button type="button" className="ck-buy" onClick={restart} data-pad-first="">
                Gerar outro Pix
              </button>
            </div>
          )}
        </section>
      </main>

      {step === "dados" && <Questions upgrade={upgrade} />}

      {step === "dados" && (
        <button
          type="button"
          className="ck-sticky"
          data-on={away || undefined}
          tabIndex={away ? 0 : -1}
          aria-hidden={!away}
          onClick={() => {
            pageRef.current?.scrollTo({ top: 0, behavior: "smooth" });
            if (looksLikeEmail(typed)) void buy();
            else inputRef.current?.focus({ preventScroll: true });
          }}
        >
          Pagar {money(total)} no Pix
        </button>
      )}
    </div>
  );
}

function Card({ name, done }: { name: string; done: boolean }) {
  const nameRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const node = nameRef.current;
    if (!node) return;
    node.style.fontSize = "";
    if (node.scrollWidth > 340) {
      node.style.fontSize = `${Math.max(26, (74 * 340) / node.scrollWidth)}px`;
    }
  }, [name]);
  return (
    <div className="ck-card" data-done={done || undefined} aria-hidden="true">
      <div>
        <img src={CARD_ART.src} alt="" width={CARD_ART.w} height={CARD_ART.h} />
        <div className="ck-label" style={{ transform: CARD_ART.label }}>
          <p ref={nameRef}>
            {[...(name || "você")].map((letter, i) => (
              <span key={`${i}${letter}`} data-ghost={name ? undefined : ""}>
                {letter}
              </span>
            ))}
          </p>
        </div>
      </div>
    </div>
  );
}

/** O recibo sai da impressora com o Pix; pago, leva o carimbo. */
function Pix({
  order,
  offer,
  paid,
  onRestart,
}: {
  order: Order;
  offer: Offer;
  paid: boolean;
  onRestart: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [left, setLeft] = useState(() => order.expires - Date.now());
  const codeRef = useRef<HTMLTextAreaElement>(null);
  const receiver = receiverOf(order.code);

  useEffect(() => {
    if (paid) return;
    const timer = window.setInterval(() => setLeft(order.expires - Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [order, paid]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(order.code);
    } catch {
      // Navegador de dentro do Instagram costuma barrar: copia do jeito antigo.
      codeRef.current?.select();
      document.execCommand("copy");
    }
    setCopied(true);
  };

  const clock = Math.max(0, Math.ceil(left / 1000));
  return (
    <div className="ck-pix">
      <div className="ck-paper-slot">
        <div className="ck-paper" data-paid={paid || undefined}>
          <img src="/images/vyron-nome.svg" alt="Vyron" width={1454} height={237} />
          <dl>
            <div>
              <dt>{offer.title}</dt>
              <dd>{money(order.extra ? order.total - (offer.extra?.price ?? 0) : order.total)}</dd>
            </div>
            {order.extra && offer.extra && (
              <div>
                <dt>{offer.extra.title}</dt>
                <dd>{money(offer.extra.price)}</dd>
              </div>
            )}
            <div>
              <dt>Total</dt>
              <dd>{money(order.total)}</dd>
            </div>
          </dl>
          <div className="ck-qr">
            <QrCode text={order.code} label="QR code do Pix" />
          </div>
          <p className="ck-mail">{order.email}</p>
          {paid && <strong className="ck-stamp">PAGO</strong>}
        </div>
      </div>

      {!paid && (
        <div className="ck-pay">
          <h2>
            <span>Aponte a câmera do app do banco</span>
            <span>Copie e pague no app do banco</span>
          </h2>
          <button
            type="button"
            className="ck-buy"
            data-copied={copied || undefined}
            data-pad-first=""
            onClick={() => void copy()}
          >
            {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
            {copied ? "Copiado! Agora abra o banco" : "Copiar código Pix"}
          </button>
          <textarea ref={codeRef} value={order.code} readOnly tabIndex={-1} aria-hidden="true" />
          <ol>
            <li>Abra o app do seu banco e entre em Pix.</li>
            <li>Escolha “Pix copia e cola” ou “Ler QR code”.</li>
            <li>
              Confira {receiver ? <b>{receiver}</b> : "o nome"} e <b>{money(order.total)}</b>.
            </li>
          </ol>
          <p className="ck-wait" role="status">
            <i aria-hidden="true" />
            Esperando seu Pix. A tela muda sozinha.
          </p>
          <p className="ck-clock">
            O código vale por mais{" "}
            <b>
              {Math.floor(clock / 60)}:{String(clock % 60).padStart(2, "0")}
            </b>
            .{" "}
            <button type="button" onClick={onRestart}>
              Trocar e-mail
            </button>
          </p>
        </div>
      )}
    </div>
  );
}

function Done({
  order,
  offer,
  upgrade,
  gift,
}: {
  order: Order | null;
  offer: Offer;
  upgrade: boolean;
  gift: boolean;
}) {
  // Pagou pelo celular: o instalador é pro PC, então vai como mensagem.
  const [phone] = useState(
    () => window.matchMedia("(pointer: coarse)").matches && "share" in navigator,
  );
  // Comprou de dentro do Vyron, com a conta que já está aberta aqui.
  const inside =
    upgrade || getStoredSession()?.user.email?.toLowerCase() === order?.email.toLowerCase();
  const steam = offer.id === "vyron-steam";
  const game =
    inside && (isPlan(offer.id) || offer.id === "infinity-upgrade") ? gameToReturn() : "";
  const download = !inside && DOWNLOAD_URL !== "";
  return (
    <div className="ck-done" role="status">
      <h1>{gift ? "Pago. O presente é da pessoa" : `Pago. O ${offer.title} é seu`}</h1>
      <p>
        {gift
          ? "Agora é só ela abrir o Vyron no PC e entrar com:"
          : inside
            ? "Já está liberado neste e-mail:"
            : "Abra o Vyron no seu PC e entre com:"}
      </p>
      <b>{order?.email}</b>
      {download && phone ? (
        <button
          type="button"
          className="ck-buy"
          onClick={() =>
            void navigator
              .share({ title: "Baixar o Vyron", url: DOWNLOAD_URL })
              .catch(() => undefined)
          }
        >
          {gift ? "Mandar o Vyron pra pessoa" : "Mandar o Vyron pro meu PC"}
        </button>
      ) : gift ? (
        <a className="ck-buy" href="/loja">
          Voltar pra Loja
        </a>
      ) : (
        <a
          className="ck-buy"
          href={download ? DOWNLOAD_URL : inside && steam ? "/vyron-steam" : game || "/"}
          data-pc={inside ? undefined : ""}
        >
          {download
            ? "Baixar o Vyron"
            : !inside
              ? "Abrir o Vyron"
              : steam
                ? "Abrir o Vyron Steam"
                : game
                  ? "Voltar pro jogo"
                  : "Voltar pro Vyron"}
        </a>
      )}
    </div>
  );
}

function Questions({ upgrade }: { upgrade: boolean }) {
  const list = [
    {
      ask: "Quando eu recebo?",
      answer:
        "Assim que o Pix cai, o que costuma levar segundos. Não precisa mandar comprovante pra ninguém.",
    },
    upgrade
      ? {
          ask: "Como eu uso depois de pagar?",
          answer: "Abra o Vyron com o mesmo e-mail da compra. Já vai estar liberado.",
        }
      : {
          ask: "Funciona em quantos PCs?",
          answer:
            "Em um. O Vyron fica ligado ao primeiro PC onde você entrar. Trocou de computador? O suporte libera o novo.",
        },
    {
      ask: "E se eu não gostar?",
      answer: "Você tem 7 dias pra desistir e receber o dinheiro de volta.",
    },
  ];
  return (
    <section className="ck-questions" aria-label="Dúvidas">
      {list.map((item) => (
        <div key={item.ask}>
          <h2>{item.ask}</h2>
          <p>{item.answer}</p>
        </div>
      ))}
    </section>
  );
}
