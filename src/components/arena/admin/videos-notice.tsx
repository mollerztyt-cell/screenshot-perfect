import { useEffect, useState } from "react";
import { Megaphone, Trash2, TvMinimalPlay } from "lucide-react";
import type { AdminAnnouncement, AdminContent, AdminVideo } from "@/lib/admin-content";
import { ConfirmButton, Field, PAGES, rotation, type Save } from "./admin-shared";
import { Monitor, VyronScreen } from "./live-screen";

/* ---------- Vídeos ---------- */

const PLACES: Record<string, { where: string; empty: string; warn?: boolean; factory?: boolean }> =
  {
    "vsl-vyron-steam": {
      where: "Passa no monitor da página de venda do Vyron Steam.",
      empty: "Sem vídeo na página de venda",
      warn: true,
    },
    "tutorial-celular": {
      where: "Abre no botão Tutorial, em Jogar no celular.",
      empty: "Sem link, o botão Tutorial não aparece",
    },
    "tutorial-multiplayer": {
      where: "Abre no tutorial do Multiplayer.",
      empty: "Passando o vídeo que já vem no Vyron",
      factory: true,
    },
  };

export function Videos({ content, save }: { content: AdminContent; save: Save }) {
  return (
    <div className="ad-videos">
      {content.videos.map((video) => (
        <VideoCard key={video.key} video={video} save={save} />
      ))}
    </div>
  );
}

const length = (seconds: number) => {
  const total = Math.round(seconds);
  return total < 60
    ? `${total} s`
    : `${Math.floor(total / 60)} min${total % 60 ? ` ${total % 60} s` : ""}`;
};

function VideoCard({ video, save }: { video: AdminVideo; save: Save }) {
  const [url, setUrl] = useState(video.url);
  useEffect(() => setUrl(video.url), [video.url]);
  /** O que o próprio vídeo respondeu, por endereço. */
  const [test, setTest] = useState<{ url: string; seconds: number | null }>({
    url: "",
    seconds: null,
  });
  const place = PLACES[video.key];
  const link = url.trim();
  const live = video.active && video.url.trim() !== "";
  const dirty = link !== video.url.trim();
  const page = /youtu\.?be|vimeo\.com|drive\.google|instagram|tiktok/i.test(link);
  const tested = test.url === link && link !== "";
  const works = tested && test.seconds !== null;
  const failed = page || (tested && test.seconds === null);

  const write = (next: Partial<AdminVideo>, what: string) =>
    save(
      (now) => ({
        ...now,
        videos: now.videos.map((item) => (item.key === video.key ? { ...item, ...next } : item)),
      }),
      `${what}: ${video.title}`,
    );
  return (
    <section>
      <Monitor
        state={dirty && link ? "preview" : live ? "air" : "off"}
        offLabel={place?.factory && !live ? "DE FÁBRICA" : "FORA DO AR"}
        label={video.title}
      >
        {link && !page ? (
          <video
            key={link}
            src={link}
            controls
            playsInline
            preload="metadata"
            onLoadedMetadata={(event) =>
              setTest({ url: link, seconds: event.currentTarget.duration })
            }
            onError={() => setTest({ url: link, seconds: null })}
          />
        ) : (
          <div className="ad-no-signal" data-warn={place?.warn && !link ? "" : undefined}>
            <TvMinimalPlay className="size-9" aria-hidden="true" />
            <p>{page ? "Esse link é de uma página" : place?.empty}</p>
          </div>
        )}
      </Monitor>
      <p>{place?.where}</p>
      <Field
        label="Link do vídeo"
        hint={
          page
            ? "YouTube, Vimeo, Drive e redes sociais não tocam aqui. Precisa do link do arquivo, terminado em .mp4 ou .webm."
            : failed
              ? "Não consegui abrir. Confira se o link termina em .mp4 ou .webm e abre sozinho no navegador."
              : works
                ? `Abriu certinho, com ${length(test.seconds ?? 0)}.`
                : "O link direto do arquivo, terminado em .mp4 ou .webm."
        }
      >
        {(id, hint) => (
          <input
            id={id}
            aria-describedby={hint}
            data-bad={failed ? "" : undefined}
            value={url}
            placeholder="https://"
            inputMode="url"
            spellCheck={false}
            onChange={(event) => setUrl(event.target.value)}
          />
        )}
      </Field>
      <div className="ad-actions">
        {(dirty || (!video.active && link)) && (
          <button
            type="button"
            className="ad-button ad-button-air"
            disabled={link !== "" && !works}
            onClick={() =>
              void write({ url: link, active: true }, link ? "Vídeo no ar" : "Vídeo sem link")
            }
          >
            {link ? "Colocar no ar" : "Salvar sem link"}
          </button>
        )}
        {dirty && (
          <button type="button" className="ad-button" onClick={() => setUrl(video.url)}>
            Descartar
          </button>
        )}
        {live && !dirty && (
          <button
            type="button"
            className="ad-button"
            onClick={() => void write({ active: false }, "Vídeo fora do ar")}
          >
            Tirar do ar
          </button>
        )}
      </div>
    </section>
  );
}

/* ---------- Aviso geral ---------- */

const BLANK: AdminAnnouncement = {
  id: "aviso-geral",
  title: "",
  body: "",
  linkLabel: "",
  linkHref: "/loja",
  active: true,
};

const MODELS: readonly { name: string; notice: Partial<AdminAnnouncement> }[] = [
  {
    name: "Manutenção",
    notice: {
      title: "Manutenção hoje às 22h",
      body: "O Multiplayer volta em 30 minutos.",
      linkLabel: "",
    },
  },
  {
    name: "Jogo novo",
    notice: {
      title: "Chegou jogo novo",
      body: "Já está no catálogo.",
      linkLabel: "Ver agora",
      linkHref: "/consoles",
    },
  },
  {
    name: "Promoção",
    notice: {
      title: "Comfort com desconto",
      body: "Só até domingo.",
      linkLabel: "Ver a Loja",
      linkHref: "/loja",
    },
  },
];

const OUTSIDE = "fora";
const same = (a: AdminAnnouncement, b: AdminAnnouncement) =>
  (["title", "body", "linkLabel", "linkHref"] as const).every(
    (key) => a[key].trim() === b[key].trim(),
  );

export function Notice({ content, save }: { content: AdminContent; save: Save }) {
  const saved = content.announcement;
  const [draft, setDraft] = useState<AdminAnnouncement>(saved ?? BLANK);
  useEffect(() => setDraft(saved ?? BLANK), [saved]);
  const slide = rotation(content)[0];
  const live = Boolean(saved?.active);
  const dirty = !same(draft, saved ?? BLANK);
  const inside = PAGES.some((page) => page.href === draft.linkHref);
  const badLink =
    draft.linkLabel.trim() !== "" && !inside && !/^https:\/\/\S+\.\S+/.test(draft.linkHref.trim());
  const ready = draft.title.trim() !== "" && !badLink;
  const edit = (change: Partial<AdminAnnouncement>) => setDraft({ ...draft, ...change });

  const publish = () =>
    save(
      (now) => ({
        ...now,
        announcement: {
          ...draft,
          id: draft.id || BLANK.id,
          title: draft.title.trim(),
          body: draft.body.trim(),
          linkLabel: draft.linkLabel.trim(),
          linkHref: draft.linkHref.trim(),
          active: true,
        },
      }),
      `Aviso no ar: ${draft.title.trim()}`,
    );

  return (
    <div className="ad-studio">
      <Monitor
        state={dirty || !saved ? "preview" : live ? "air" : "off"}
        label={
          live && !dirty
            ? "Aparece no topo pra todo mundo. Cada um pode fechar o seu."
            : live
              ? "Mudanças que ainda não foram pro ar"
              : saved && !dirty
                ? "Guardado, ninguém vê"
                : "Só você está vendo"
        }
      >
        {slide && <VyronScreen slide={slide} notice={draft} zoom={1.9} />}
      </Monitor>
      <form
        className="ad-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (ready) void publish();
        }}
      >
        <div className="ad-models" role="group" aria-label="Começar de um modelo">
          <span>Começar de um modelo</span>
          {MODELS.map((model, order) => (
            <button
              key={model.name}
              type="button"
              data-pad-first={order === 0 ? "" : undefined}
              onClick={() => edit(model.notice)}
            >
              {model.name}
            </button>
          ))}
        </div>
        <Field
          label="Título"
          {...(live && dirty && saved?.title === draft.title.trim()
            ? { hint: "Quem já fechou este aviso só vê de novo se o título mudar." }
            : {})}
        >
          {(id, hint) => (
            <input
              id={id}
              aria-describedby={hint}
              value={draft.title}
              maxLength={60}
              placeholder="Manutenção hoje às 22h"
              onChange={(event) => edit({ title: event.target.value })}
            />
          )}
        </Field>
        <Field label="Texto">
          {(id) => (
            <input
              id={id}
              value={draft.body}
              maxLength={120}
              placeholder="O Multiplayer volta em 30 minutos."
              onChange={(event) => edit({ body: event.target.value })}
            />
          )}
        </Field>
        <div className="ad-row">
          <Field label="Botão">
            {(id) => (
              <input
                id={id}
                value={draft.linkLabel}
                maxLength={24}
                placeholder="Sem botão"
                onChange={(event) => edit({ linkLabel: event.target.value })}
              />
            )}
          </Field>
          <Field label="Leva pra">
            {(id) => (
              <select
                id={id}
                disabled={!draft.linkLabel.trim()}
                value={inside ? draft.linkHref : OUTSIDE}
                onChange={(event) =>
                  edit({
                    linkHref: event.target.value === OUTSIDE ? "https://" : event.target.value,
                  })
                }
              >
                {PAGES.map((page) => (
                  <option key={page.href} value={page.href}>
                    {page.label}
                  </option>
                ))}
                <option value={OUTSIDE}>Um site de fora</option>
              </select>
            )}
          </Field>
        </div>
        {draft.linkLabel.trim() !== "" && !inside && (
          <Field
            label="Endereço do site"
            {...(badLink ? { hint: "Precisa começar com https:// e ter o endereço inteiro." } : {})}
          >
            {(id, hint) => (
              <input
                id={id}
                aria-describedby={hint}
                value={draft.linkHref}
                inputMode="url"
                spellCheck={false}
                onChange={(event) => edit({ linkHref: event.target.value })}
              />
            )}
          </Field>
        )}
        <div className="ad-actions">
          {(dirty || !live) && (
            <button type="submit" className="ad-button ad-button-air" disabled={!ready}>
              <Megaphone className="size-4" aria-hidden="true" />
              {live ? "Atualizar no ar" : "Colocar no ar"}
            </button>
          )}
          {dirty && saved && (
            <button type="button" className="ad-button" onClick={() => setDraft(saved)}>
              Descartar
            </button>
          )}
          {live && !dirty && saved && (
            <button
              type="button"
              className="ad-button"
              onClick={() =>
                void save(
                  (now) => ({ ...now, announcement: { ...saved, active: false } }),
                  `Aviso fora do ar: ${saved.title}`,
                )
              }
            >
              Tirar do ar
            </button>
          )}
          {saved && (
            <ConfirmButton
              className="ad-button ad-danger"
              sure="Apagar mesmo?"
              onConfirm={() =>
                void save(
                  (now) => ({ ...now, announcement: null }),
                  `Aviso apagado: ${saved.title}`,
                )
              }
            >
              <Trash2 className="size-4" aria-hidden="true" />
              Apagar
            </ConfirmButton>
          )}
        </div>
      </form>
    </div>
  );
}
