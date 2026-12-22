import { useState } from "react";
import { Gem } from "lucide-react";
import { useComfort } from "@/lib/comfort";
import type { ProfileIdentity } from "@/lib/profile";
import { cn } from "@/lib/utils";

export type ComfortBadgeSize = "lg" | "md" | "sm" | "xs";
export type ComfortBadgePosition = "bottom" | "corner" | "bottom-left";

const BADGE_SIZE: Record<ComfortBadgeSize, string> = {
  lg: "size-9 [&_svg]:size-[18px]",
  md: "size-7 [&_svg]:size-3.5",
  sm: "size-5 [&_svg]:size-[11px]",
  xs: "size-4 [&_svg]:size-[9px]",
};

const BADGE_POSITION: Record<ComfortBadgePosition, string> = {
  // Avatar grande (Início/Perfil): selo centrado na borda inferior,
  // sobrepondo o círculo, como no modelo.
  bottom: "bottom-0 left-1/2 -translate-x-1/2 translate-y-1/3",
  corner: "-right-0.5 -bottom-0.5",
  "bottom-left": "-bottom-0.5 -left-0.5",
};

/**
 * Selo do Vyron Comfort: disco preto com o diamante roxo na borda do
 * avatar. Só aparece pra quem assinou (flag local hoje, conta no
 * Supabase depois — a checagem mora em `useComfort`). O pai precisa
 * ser `relative` e não pode recortar (`overflow-hidden`).
 */
export function ComfortBadge({
  size = "md",
  position,
  className,
}: {
  size?: ComfortBadgeSize;
  position?: ComfortBadgePosition;
  className?: string;
}) {
  const comfort = useComfort();
  if (!comfort) return null;
  return (
    <span
      role="img"
      aria-label="Vyron Comfort"
      title="Vyron Comfort"
      className={cn(
        "absolute z-10 flex shrink-0 items-center justify-center rounded-full bg-black shadow-[0_2px_10px_rgb(0_0_0/0.55)] ring-1 ring-white/15",
        BADGE_SIZE[size],
        BADGE_POSITION[position ?? (size === "lg" ? "bottom" : "corner")],
        className,
      )}
    >
      <Gem className="fill-violet-500 text-violet-300" aria-hidden="true" />
    </span>
  );
}

/**
 * Avatar do usuário: foto do Perfil quando houver, senão a inicial do
 * nome. O tamanho/fundo/anel vêm do `className` de cada tela; aqui só
 * garantimos o círculo recortado pra foto não vazar. Com
 * `comfortBadge`, quem assinou o Comfort ganha o selo na borda.
 */
export function IdentityAvatar({
  identity,
  className,
  wrapperClassName,
  comfortBadge,
  badgePosition,
  badgeClassName,
}: {
  identity: ProfileIdentity;
  className?: string;
  wrapperClassName?: string;
  comfortBadge?: ComfortBadgeSize;
  badgePosition?: ComfortBadgePosition;
  badgeClassName?: string;
}) {
  // Foto salva quebrada (data URL corrompida, link morto) caía no
  // ícone de imagem quebrada; agora volta pra inicial. Guarda a URL
  // que falhou pra uma foto nova tentar de novo.
  const [failedAvatar, setFailedAvatar] = useState<string | null>(null);
  const avatar = (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-full",
        className,
      )}
    >
      {identity.avatar && identity.avatar !== failedAvatar ? (
        <img
          src={identity.avatar}
          alt=""
          draggable={false}
          onError={() => setFailedAvatar(identity.avatar)}
          className="size-full object-cover"
        />
      ) : (
        identity.initial
      )}
    </span>
  );
  if (!comfortBadge) return avatar;
  return (
    <span className={cn("relative inline-flex shrink-0", wrapperClassName)}>
      {avatar}
      <ComfortBadge size={comfortBadge} position={badgePosition} className={badgeClassName} />
    </span>
  );
}
