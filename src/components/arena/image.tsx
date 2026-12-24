import { useState, type ComponentProps } from "react";
import { assetUrl } from "@/lib/assets";
import { cn } from "@/lib/utils";

type ImageProps = Omit<ComponentProps<"img">, "src"> & {
  src: string;
  fill?: boolean;
  priority?: boolean;
  /** Capa de jogo: baixa em tamanho de miniatura e tem plano B se falhar. */
  cover?: boolean;
  /** Endereços tentados depois dos da capa, na ordem (miniatura da loja). */
  fallbacks?: string[];
  /**
   * Capa deitada (plano B sem library_600x900) entra inteira, sem zoom
   * nem corte, com faixa escura em cima/embaixo em vez de ampliar.
   */
  containWide?: boolean;
};

/** Largura da miniatura: a grade mostra ~220px, sobra pra tela com zoom. */
const COVER_WIDTH = 400;

/**
 * Endereços de uma capa, na ordem de tentativa. O original costuma ter
 * de 300 KB a 1 MB pra aparecer com 220px; a miniatura tem uns 30 KB.
 * - IGDB já entrega pronto no tamanho certo.
 * - O resto passa pelo redutor (wsrv.nl); se ele falhar, tenta o original.
 */
export function coverSources(src: string): string[] {
  if (!/^https?:\/\//.test(src)) return [assetUrl(src)];
  const igdb = src.match(
    /^https?:\/\/images\.igdb\.com\/igdb\/image\/upload\/[^/]+\/(co\w+)\.\w+$/,
  );
  const small = igdb
    ? `https://images.igdb.com/igdb/image/upload/t_cover_big_2x/${igdb[1]}.webp`
    : `https://wsrv.nl/?url=${encodeURIComponent(src)}&w=${COVER_WIDTH}&we&output=webp&q=82`;
  // Jogo antigo da Steam pode não ter capa de biblioteca, mas tem a
  // arte deitada da loja no mesmo CDN: entra depois do original.
  const steam = src.match(/^(https?:\/\/[^/]+\/steam\/apps\/\d+)\/library_600x900\.jpg$/);
  const extra = steam ? [`${steam[1]}/header.jpg`, `${steam[1]}/capsule_616x353.jpg`] : [];
  // Repetido não conta: o navegador não tenta de novo o mesmo endereço.
  return [...new Set([small, src, ...extra])];
}

export default function Image({
  src,
  alt = "",
  fill = false,
  priority = false,
  cover = false,
  fallbacks,
  containWide = false,
  loading,
  className,
  style,
  width,
  height,
  onError,
  onLoad,
  ...props
}: ImageProps) {
  // Guarda qual endereço falhou junto do src: capa nova recomeça do primeiro.
  const [failed, setFailed] = useState({ src, count: 0 });
  const sources = [
    ...new Set([
      ...(cover ? coverSources(src) : [assetUrl(src)]),
      ...(fallbacks ?? []).map(assetUrl),
    ]),
  ];
  const step = failed.src === src ? Math.min(failed.count, sources.length - 1) : 0;
  // Deitada ou em pé, medido na imagem que carregou de verdade.
  const [shape, setShape] = useState({ src: "", wide: false });
  const wide = containWide && shape.src === sources[step] && shape.wide;
  return (
    <img
      {...props}
      src={sources[step]}
      alt={alt}
      width={fill ? undefined : width}
      height={fill ? undefined : height}
      loading={priority ? "eager" : (loading ?? "lazy")}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      onLoad={(event) => {
        const img = event.currentTarget;
        if (containWide) {
          setShape({ src: sources[step] ?? "", wide: img.naturalWidth > img.naturalHeight });
        }
        onLoad?.(event);
      }}
      onError={(event) => {
        // Quem usa só fica sabendo quando todos os endereços falharam.
        if (step < sources.length - 1) setFailed({ src, count: step + 1 });
        else onError?.(event);
      }}
      className={cn(fill && "absolute inset-0 size-full", className)}
      style={wide ? { ...style, objectFit: "contain", background: "#0b0d12" } : style}
    />
  );
}
