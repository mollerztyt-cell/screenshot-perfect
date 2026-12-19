import Image from "@/components/arena/image";
import { Gem } from "lucide-react";
import { ToastButton } from "@/components/arena/toast-button";
import { cn } from "@/lib/utils";

export type StoreNodeData = {
  id: string;
  name: string;
  x: number;
  y: number;
  label: "top" | "bottom";
  glow: string;
};

export function StoreNode({
  node,
  active,
  onHover,
  onFocusChange,
}: {
  node: StoreNodeData;
  active: boolean;
  onHover: (hovered: boolean) => void;
  onFocusChange: (focused: boolean) => void;
}) {
  const labels = (
    <span className="store-labels flex flex-col items-center" style={{ gap: "calc(var(--u) * 4)" }}>
      <span
        className="font-bold whitespace-nowrap text-foreground"
        style={{ fontSize: "max(13px, calc(var(--u) * 15))" }}
      >
        {node.name}
      </span>
      <span
        className="flex items-center font-semibold whitespace-nowrap text-primary"
        style={{ fontSize: "max(11px, calc(var(--u) * 12.5))", gap: "calc(var(--u) * 6)" }}
      >
        <Gem className="size-3" aria-hidden="true" />
        Vyron Comfort
      </span>
    </span>
  );

  return (
    <ToastButton
      message={`Conectando ${node.name}`}
      description="Faça login para importar sua biblioteca para a Vyron."
      aria-label={`Conectar ${node.name}`}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      onFocus={() => onFocusChange(true)}
      onBlur={() => onFocusChange(false)}
      className={cn(
        "store-node group pointer-events-auto cursor-pointer absolute left-0 flex -translate-x-1/2 flex-col items-center rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring",
        node.label === "top"
          ? "bottom-0 translate-y-[calc(var(--u)*56)]"
          : "top-0 -translate-y-[calc(var(--u)*56)]",
      )}
      style={{ gap: "calc(var(--u) * 14)", ["--glow" as string]: node.glow }}
    >
      {node.label === "top" && labels}
      <span
        className="store-tile pointer-events-none relative block shrink-0 overflow-hidden"
        style={{
          width: "calc(var(--u) * 112)",
          height: "calc(var(--u) * 112)",
          borderRadius: "calc(var(--u) * 26)",
          transform: active ? "scale(1.22)" : "scale(1)",
          transformOrigin: "center",
        }}
      >
        <Image
          src={`/images/stores/${node.id}.png`}
          alt=""
          fill
          sizes="112px"
          priority
          className="scale-[1.04] object-cover"
        />
      </span>
      {node.label === "bottom" && labels}
    </ToastButton>
  );
}
