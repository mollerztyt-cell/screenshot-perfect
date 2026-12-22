import type { ProfileIdentity } from "@/lib/profile";
import { cn } from "@/lib/utils";

/**
 * Avatar do usuário: foto do Perfil quando houver, senão a inicial do
 * nome. O tamanho/fundo/anel vêm do `className` de cada tela; aqui só
 * garantimos o círculo recortado pra foto não vazar.
 */
export function IdentityAvatar({
  identity,
  className,
}: {
  identity: ProfileIdentity;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-full",
        className,
      )}
    >
      {identity.avatar ? (
        <img src={identity.avatar} alt="" className="size-full object-cover" />
      ) : (
        identity.initial
      )}
    </span>
  );
}
