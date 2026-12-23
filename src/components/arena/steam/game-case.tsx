import type { Ref } from "react";
import Image from "@/components/arena/image";
import { BpMedia } from "@/components/arena/big-picture/bp-cinema";
import { CoverCase, hideBroken } from "@/components/arena/moments/moments";
import { saveMediaKind, shortConsoleName } from "@/lib/home";
import type { ShelfGame } from "./steam-shelf";

/** A caixinha do jogo em pé na mesa. Aberta, mostra o disco no encaixe. */
export function GameCase({
  game,
  open,
  empty,
  trayRef,
}: {
  game: ShelfGame;
  open: boolean;
  /** O disco já saiu. */
  empty: boolean;
  trayRef: Ref<HTMLSpanElement>;
}) {
  return (
    <span key={game.id} className="vs-case" data-open={open ? "" : undefined} aria-hidden="true">
      <span className="vs-case-body">
        <span className="vs-case-tray">
          <span ref={trayRef} className="vs-case-disc" data-gone={empty ? "" : undefined}>
            <BpMedia kind={saveMediaKind(game.console)} cover={game.cover} size={200} />
          </span>
        </span>
        <span className="vs-case-spine">
          <b>{shortConsoleName(game.console)}</b>
          <span>{game.title}</span>
        </span>
        <span className="vs-case-lid">
          <span className="vs-case-front">
            <CoverCase title={game.title} console={game.console} />
            <Image cover priority src={game.cover} alt="" draggable={false} onError={hideBroken} />
          </span>
          {/* Por dentro da tampa, o manual preso nas travas. */}
          <span className="vs-case-inside">
            <Image cover priority src={game.cover} alt="" draggable={false} onError={hideBroken} />
          </span>
        </span>
      </span>
    </span>
  );
}
