import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Check,
  ChevronDown,
  ClipboardCopy,
  Crown,
  Download,
  Gamepad2,
  Headphones,
  Mic,
  PlayCircle,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { useComfort } from "@/lib/comfort";
import { consoles } from "@/lib/data";
import { pageHead } from "@/lib/metadata";
import {
  buildDiagnosticsText,
  collectDiagnosticsEnv,
  listGameRequests,
  saveGameRequest,
  type GameRequest,
} from "@/lib/settings";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/suporte")({
  component: SuportePage,
  head: () =>
    pageHead(
      "Suporte",
      "Ajuda rápida com jogos, controle, downloads, microfone e Comfort — e peça um jogo pro catálogo.",
    ),
});

const panel = "rounded-2xl border border-white/10 bg-card/70 p-5";

type Problem = {
  id: string;
  icon: LucideIcon;
  title: string;
  steps: string[];
  link?: { to: "/controle" | "/downloads" | "/multiplayer" | "/loja" | "/configuracoes"; label: string };
};

const problems: Problem[] = [
  {
    id: "jogo-nao-abre",
    icon: PlayCircle,
    title: "O jogo não abre",
    steps: [
      "Na prévia web os jogos ainda não iniciam daqui — baixar, instalar e jogar é no app Windows.",
      "Confira se o emulador do console está instalado na aba Emuladores.",
      "Se o jogo pede Comfort ou Stars Pack, o plano dele aparece na Loja.",
    ],
    link: { to: "/loja", label: "Ver planos na Loja" },
  },
  {
    id: "controle",
    icon: Gamepad2,
    title: "O controle não responde",
    steps: [
      "Conecte o controle por cabo ou Bluetooth e aperte qualquer botão pra ele acordar.",
      "Abra a aba Controle: se ele aparecer lá, o Vyron já enxergou — aí é só mapear os botões.",
      "Se nem aparecer, teste em outra porta USB e feche programas que prendem o controle (Steam aberta costuma prender).",
    ],
    link: { to: "/controle", label: "Abrir a aba Controle" },
  },
  {
    id: "download",
    icon: Download,
    title: "Download travado",
    steps: [
      "Na prévia web o download é uma demonstração; o download de verdade, com retomada, vem no app Windows.",
      "Confira sua conexão e se há espaço livre no disco antes de tentar de novo.",
      "Se travar sempre no mesmo ponto, anote o jogo e use o diagnóstico aqui do lado ao pedir ajuda.",
    ],
    link: { to: "/downloads", label: "Ver Downloads" },
  },
  {
    id: "microfone",
    icon: Mic,
    title: "Microfone não funciona na sala",
    steps: [
      "Quando o navegador pedir permissão de microfone, aceite — sem isso a sala não ouve você.",
      "Confira se o microfone certo está como padrão no Windows (Configurações → Sistema → Som → Entrada).",
      "Na sala, o botão precisa estar em “Microfone ligado” e o anel do seu avatar acende quando você fala.",
    ],
    link: { to: "/multiplayer", label: "Abrir o Multiplayer" },
  },
  {
    id: "comfort",
    icon: Crown,
    title: "Conta e Comfort",
    steps: [
      "Pra entrar no Vyron basta o seu e-mail. Ele fica ligado ao PC onde você entrou primeiro.",
      "Trocou de computador ou de placa-mãe? Fale com a gente que liberamos o seu e-mail no PC novo.",
      "Se o Comfort não aparecer ativo depois da compra, recarregue a página e confira em Configurações → Conta.",
    ],
    link: { to: "/configuracoes", label: "Ver minha conta" },
  },
];

function SuportePage() {
  const comfort = useComfort();
  const [openProblem, setOpenProblem] = useState<string | null>("jogo-nao-abre");
  const [gameName, setGameName] = useState("");
  const [consoleName, setConsoleName] = useState("");
  const [requests, setRequests] = useState<GameRequest[]>([]);
  const [justSaved, setJustSaved] = useState(false);
  const [diagnostics, setDiagnostics] = useState("");
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    setRequests(listGameRequests());
    setDiagnostics(buildDiagnosticsText(collectDiagnosticsEnv(comfort)));
  }, [comfort]);

  useEffect(() => () => window.clearTimeout(copiedTimer.current), []);

  function submitRequest(event: FormEvent) {
    event.preventDefault();
    const saved = saveGameRequest(gameName, consoleName);
    if (!saved) {
      // Botão já bloqueia nome vazio; aqui é storage que não gravou.
      if (gameName.trim()) {
        toast.error("Não deu pra salvar o pedido neste navegador");
      }
      return;
    }
    setRequests(listGameRequests());
    setGameName("");
    setJustSaved(true);
  }

  async function copyDiagnostics() {
    // Relê na hora de copiar: online/tela podem ter mudado com a página aberta.
    const fresh = buildDiagnosticsText(collectDiagnosticsEnv(comfort));
    setDiagnostics(fresh);
    let ok = false;
    try {
      await navigator.clipboard.writeText(fresh);
      ok = true;
    } catch {
      const area = document.createElement("textarea");
      area.value = fresh;
      document.body.appendChild(area);
      area.select();
      try {
        ok = document.execCommand("copy");
      } catch {
        ok = false;
      }
      area.remove();
    }
    if (!ok) {
      toast.error("Não deu pra copiar — selecione o texto e copie manualmente");
      return;
    }
    setCopied(true);
    toast.success("Diagnóstico copiado");
    window.clearTimeout(copiedTimer.current);
    copiedTimer.current = window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="mx-auto flex min-h-full w-full max-w-6xl flex-col px-6 py-6 lg:px-8">
      <header className="mb-5">
        <h1 className="text-2xl font-extrabold tracking-tight">Suporte</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Resolve o comum aqui mesmo, sem sair do Vyron.
        </p>
      </header>

      <div className="grid flex-1 content-start gap-4 lg:grid-cols-[1.15fr_1fr]">
        <section className={panel} aria-label="Problemas comuns">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold tracking-wide">
            <Headphones className="size-4 text-violet-300" aria-hidden="true" />
            Problemas comuns
          </h2>
          <div className="space-y-2">
            {problems.map((problem) => {
              const open = openProblem === problem.id;
              const Icon = problem.icon;
              return (
                <div
                  key={problem.id}
                  className={cn(
                    "rounded-xl transition-opacity",
                    open ? "bg-white/[0.04] opacity-100" : "bg-black/30 opacity-70 hover:opacity-100",
                  )}
                >
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenProblem(open ? null : problem.id)}
                    className="flex w-full items-center gap-3 px-3 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-violet-300"
                  >
                    <Icon
                      className={cn("size-4 shrink-0", open ? "text-violet-300" : "text-zinc-400")}
                      aria-hidden="true"
                    />
                    <span className="flex-1 text-sm font-bold">{problem.title}</span>
                    <ChevronDown
                      className={cn("size-4 text-muted-foreground transition-transform", open && "rotate-180")}
                      aria-hidden="true"
                    />
                  </button>
                  {open && (
                    <div className="px-3 pb-3 pl-10">
                      <ol className="list-decimal space-y-1.5 text-sm leading-relaxed text-muted-foreground">
                        {problem.steps.map((step) => (
                          <li key={step}>{step}</li>
                        ))}
                      </ol>
                      {problem.link && (
                        <Link
                          to={problem.link.to}
                          className="mt-2.5 inline-block rounded-lg border border-white/15 px-3 py-1.5 text-xs font-bold hover:bg-white/10"
                        >
                          {problem.link.label}
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <p className="mt-4 flex items-start gap-2 text-xs text-muted-foreground">
            <Headphones className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            Atendimento humano: em breve, junto com as contas. Por enquanto, o diagnóstico aqui do
            lado já deixa tudo pronto pra quando ele abrir.
          </p>
        </section>

        <div className="space-y-4">
          <section className={panel} aria-label="Pedir um jogo">
            <h2 className="mb-1 flex items-center gap-2 text-sm font-extrabold tracking-wide">
              <Sparkles className="size-4 text-violet-300" aria-hidden="true" />
              Pedir um jogo
            </h2>
            <p className="mb-3 text-xs text-muted-foreground">
              Faltou algum no catálogo? Deixa o pedido salvo aqui.
            </p>
            <form onSubmit={submitRequest} className="space-y-2">
              <input
                value={gameName}
                onChange={(event) => {
                  setGameName(event.target.value);
                  setJustSaved(false);
                }}
                placeholder="Nome do jogo"
                maxLength={120}
                aria-label="Nome do jogo"
                className="w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2.5 text-sm outline-none placeholder:text-zinc-500 focus:border-violet-400"
              />
              <div className="flex gap-2">
                <select
                  value={consoleName}
                  onChange={(event) => {
                    setConsoleName(event.target.value);
                    setJustSaved(false);
                  }}
                  aria-label="Console do jogo"
                  className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/30 px-3 py-2.5 text-sm outline-none focus:border-violet-400"
                >
                  <option value="">Console (opcional)</option>
                  {consoles.map((consoleItem) => (
                    <option key={consoleItem.name} value={consoleItem.name}>
                      {consoleItem.name}
                    </option>
                  ))}
                  <option value="Outro / não sei">Outro / não sei</option>
                </select>
                <button
                  type="submit"
                  disabled={!gameName.trim()}
                  className="shrink-0 rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-violet-400 disabled:bg-zinc-800 disabled:text-zinc-500"
                >
                  Pedir
                </button>
              </div>
            </form>
            {justSaved && (
              <p className="mt-3 flex items-start gap-2 text-xs text-emerald-300" role="status">
                <Check className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                Pedido salvo neste navegador. O envio de verdade pra equipe vem junto com as
                contas — nada foi enviado ainda.
              </p>
            )}
            {requests.length > 0 && (
              <ul className="mt-3 space-y-1 border-t border-white/10 pt-3 text-xs text-muted-foreground">
                {requests.slice(0, 3).map((request) => (
                  <li key={`${request.requestedAt}-${request.game}`} className="flex justify-between gap-3">
                    <span className="truncate font-semibold text-foreground">{request.game}</span>
                    <span className="shrink-0">{request.console}</span>
                  </li>
                ))}
                {requests.length > 3 && <li>e mais {requests.length - 3} pedido(s) salvo(s).</li>}
              </ul>
            )}
          </section>

          <section className={panel} aria-label="Diagnóstico do PC">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-sm font-extrabold tracking-wide">Diagnóstico pra enviar no suporte</h2>
              <button
                type="button"
                onClick={copyDiagnostics}
                className="flex shrink-0 items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-bold hover:bg-white/10"
              >
                {copied ? (
                  <Check className="size-3.5 text-emerald-300" aria-hidden="true" />
                ) : (
                  <ClipboardCopy className="size-3.5" aria-hidden="true" />
                )}
                {copied ? "Copiado" : "Copiar"}
              </button>
            </div>
            <pre className="overflow-x-auto rounded-xl bg-black/40 p-3 font-mono text-[11px] leading-relaxed whitespace-pre-wrap text-zinc-300">
              {diagnostics || "Lendo o navegador…"}
            </pre>
            <p className="mt-2 text-xs text-muted-foreground">
              Só o que o navegador expõe — GPU e disco de verdade, só no app Windows.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
