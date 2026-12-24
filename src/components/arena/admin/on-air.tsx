import { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import type { AdminContent } from "@/lib/admin-content";
import { rotation, when, type TabId } from "./admin-shared";
import { Monitor, VyronScreen } from "./live-screen";

const SLIDE_MS = 6000;

export type LogEntry = { what: string; at: string | number };

const count = (amount: number, one: string, many: string) =>
  `${amount} ${amount === 1 ? one : many}`;

export function OnAir({
  content,
  log,
  remote,
  go,
}: {
  content: AdminContent;
  log: readonly LogEntry[];
  remote: boolean;
  go: (tab: TabId) => void;
}) {
  const slides = rotation(content);
  const [index, setIndex] = useState(0);
  const at = index % slides.length;
  useEffect(() => {
    const timer = window.setTimeout(() => setIndex(at + 1), SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [at, slides.length]);
  const slide = slides[at];

  const own = slides.filter((item) => item.own).length;
  const added = content.catalogOverrides.filter((rule) => rule.active && rule.action === "add");
  const hidden = content.catalogOverrides.filter((rule) => rule.active && rule.action === "hide");
  const vsl = content.videos.find((video) => video.key === "vsl-vyron-steam");
  const linked = content.videos.filter((video) => video.active && video.url.trim()).length;
  const notice = content.announcement?.active ? content.announcement : null;

  const channels: { tab: TabId; title: string; text: string; on: boolean; warn?: boolean }[] = [
    {
      tab: "banners",
      title: "Banners do Início",
      text:
        own === 0
          ? "Girando os 9 de fábrica"
          : content.bannersReplace
            ? `Só ${count(own, "seu", "seus")}`
            : `${count(own, "seu", "seus")} e mais 9 de fábrica`,
      on: own > 0,
    },
    {
      tab: "aviso",
      title: "Aviso geral",
      text: notice ? notice.title : "Nenhum aviso no ar",
      on: Boolean(notice),
    },
    {
      tab: "jogos",
      title: "Jogos do catálogo",
      text:
        added.length + hidden.length === 0
          ? "Como veio de fábrica"
          : [
              added.length > 0 && count(added.length, "jogo adicionado", "jogos adicionados"),
              hidden.length > 0 && `${hidden.length} fora do catálogo`,
            ]
              .filter(Boolean)
              .join(", "),
      on: added.length + hidden.length > 0,
    },
    {
      tab: "videos",
      title: "Vídeos",
      text:
        vsl?.active && vsl.url.trim()
          ? `${linked} de 3 com link do painel`
          : "A VSL do Vyron Steam está sem vídeo",
      on: linked > 0,
      warn: !(vsl?.active && vsl.url.trim()),
    },
  ];

  return (
    <div className="ad-air">
      <Monitor
        state="air"
        label="O que as pessoas veem ao abrir o Vyron"
        aside={<small>{slide?.own ? "Banner seu" : "Banner de fábrica"}</small>}
      >
        {slide && <VyronScreen slide={slide} dots={slides.length} current={at} notice={notice} />}
      </Monitor>
      <div className="ad-air-side">
        <ul className="ad-channels">
          {channels.map((channel, order) => (
            <li key={channel.tab}>
              <button
                type="button"
                data-pad-first={order === 0 ? "" : undefined}
                data-on={channel.on ? "" : undefined}
                data-warn={channel.warn ? "" : undefined}
                onClick={() => go(channel.tab)}
              >
                <i aria-hidden="true" />
                <span>
                  <b>{channel.title}</b>
                  <small>{channel.text}</small>
                </span>
                <ChevronRight className="size-5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <section className="ad-log">
          <h2>Últimas mudanças</h2>
          {log.length === 0 ? (
            <p>O que você mudar aparece aqui, com a hora.</p>
          ) : (
            <ol>
              {log.slice(0, 7).map((entry, order) => (
                <li key={`${entry.at}-${order}`}>
                  <span>{entry.what}</span>
                  <time>{when(entry.at)}</time>
                </li>
              ))}
            </ol>
          )}
        </section>
        {!remote && (
          <details className="ad-setup">
            <summary>Como fazer valer pra todo mundo</summary>
            <ol>
              <li>
                Crie um projeto no Supabase e rode o arquivo{" "}
                <code>docs/supabase-admin-schema.sql</code> no SQL Editor dele.
              </li>
              <li>Crie a sua conta em Authentication, com uma senha forte.</li>
              <li>
                Rode a última linha do arquivo com o seu e-mail. Ela faz de você a única conta
                admin.
              </li>
              <li>
                Ponha <code>VITE_SUPABASE_URL</code>, <code>VITE_SUPABASE_ANON_KEY</code> e{" "}
                <code>VITE_VYRON_ADMIN_EMAIL</code> nas variáveis do app. A chave é a pública
                (anon), nunca a service_role.
              </li>
            </ol>
          </details>
        )}
      </div>
    </div>
  );
}
