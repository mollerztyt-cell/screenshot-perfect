import Image from "@/components/arena/image";
import { Gem, X } from "lucide-react";
import { useRef } from "react";
import { Link } from "@tanstack/react-router";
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
  const dialog = useRef<HTMLDialogElement>(null);
  const descriptions: Record<string, string> = {
    xbox: "Veja aqui os jogos do app Xbox e do Game Pass instalados neste PC, com as capas, e jogue com um clique.",
    steam: "Veja todos os seus jogos da Steam aqui, com as capas, e jogue com um clique.",
    epic: "Veja os jogos da sua conta Epic aqui, com as capas, e jogue com um clique.",
    ea: "Veja aqui os jogos da EA instalados neste PC, com as capas, e jogue com um clique.",
    ubisoft: "Veja aqui os jogos da Ubisoft instalados neste PC, com as capas, e jogue com um clique.",
    battle: "Veja aqui os jogos do Battle.net instalados neste PC, com as capas, e jogue com um clique.",
  };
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
    <>
    <button type="button" onClick={() => dialog.current?.showModal()}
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
          transform: active ? "scale(1.08)" : "scale(1)",
          transformOrigin: "center",
          transition: "transform 300ms cubic-bezier(.2,.8,.2,1)",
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
    </button>
    <dialog ref={dialog} aria-label={node.name + " no Vyron Comfort"} onClick={(e) => { if (e.target === e.currentTarget) dialog.current?.close(); }} className="fixed inset-0 m-auto w-[min(520px,calc(100vw-32px))] max-w-none overflow-hidden rounded-[20px] border border-white/5 bg-[#111015] p-0 text-white shadow-2xl backdrop:bg-black/65 backdrop:backdrop-blur-[5px] open:animate-[vyron-dialog-in_240ms_cubic-bezier(.2,.8,.2,1)_both]">
      <div className="relative isolate grid h-[158px] grid-cols-[1fr_auto_1fr] items-center gap-3 px-10">
        <style>{`@keyframes vyron-dialog-in { from { opacity: 0; transform: scale(.96); } to { opacity: 1; transform: scale(1); } }`}</style>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" style={{background: `radial-gradient(ellipse at 24% 15%, #8b45d52b, transparent 65%), radial-gradient(ellipse at 78% 20%, rgb(${node.glow} / .17), transparent 65%), linear-gradient(to bottom, #171522, #111015)`}} />
        <button type="button" aria-label="Fechar" onClick={() => dialog.current?.close()} className="absolute right-3 top-3 rounded-xl bg-black/40 p-2 hover:bg-black/70"><X className="size-4" /></button>
        <div aria-label="Vyron Comfort" className="flex aspect-square w-[100px] max-w-full flex-col items-center justify-center gap-1.5 justify-self-center rounded-full border border-violet-400/40 bg-[radial-gradient(ellipse_at_35%_15%,#181720_0%,#0e0e14_45%,#08080b_85%)] shadow-[0_0_22px_#9a48ff15]">
          <span className="pl-[.17em] text-[15px] font-bold tracking-[.17em] text-white">VYRON</span>
          <span className="pl-[.32em] text-[7px] font-semibold tracking-[.32em] text-violet-300">COMFORT</span>
        </div>
        <div className="flex items-center justify-center gap-3"><span className="h-px w-8 bg-gradient-to-r from-transparent to-violet-400" />
        <X className="size-5" />
        <span className="h-px w-8 bg-gradient-to-r from-sky-400 to-transparent" /></div>
        <Image src={`/images/stores/${node.id}.png`} alt={node.name} width={82} height={82} priority className="size-[82px] justify-self-center shrink-0 rounded-[22px] object-cover" style={{boxShadow: `0 10px 35px rgb(${node.glow} / .48), 0 0 55px rgb(${node.glow} / .18)`}} />
      </div>
      <div className="px-6 pb-6 pt-4">
        <h2 className="text-xl font-bold tracking-tight">Desbloqueie {node.name} com Vyron Comfort</h2>
        <p className="mt-3 text-sm leading-relaxed text-white/50">{descriptions[node.id]}</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/5 px-6 py-5">
        <div><p className="text-xl font-bold">R$ 49,90</p><p className="text-xs text-white/50">uma vez só, fica na licença</p></div>
        <div className="flex gap-2">
          <button type="button" onClick={() => dialog.current?.close()} className="rounded-xl bg-white/5 px-4 py-3 text-xs font-bold text-white/70 hover:bg-white/10">Agora não</button>
          <Link to="/loja" search={{produto:"comfort"}} onClick={() => dialog.current?.close()} className="rounded-xl bg-gradient-to-br from-[#bd96ff] to-[#9361e8] px-4 py-3 text-xs font-bold text-white shadow-[0_8px_24px_#9b65ff40] transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 hover:shadow-[0_10px_30px_#9b65ff65] active:translate-y-0">Ver o Vyron Comfort</Link>
        </div>
      </div>
    </dialog>
    </>
  );
}
