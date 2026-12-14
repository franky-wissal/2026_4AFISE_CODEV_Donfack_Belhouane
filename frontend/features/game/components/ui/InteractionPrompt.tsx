"use client";

import { promptText } from "../../world/targets";
import { useGameState } from "../../state/GameStoreContext";
import { KeyCap } from "./KeyCap";

/** "E — Accueillir …", shown while the director stands next to something usable. */
export function InteractionPrompt() {
  const focus = useGameState((s) => s.focus);
  const overlay = useGameState((s) => s.overlay);
  const work = useGameState((s) => s.work);
  const text = useGameState((s) => (s.focus ? promptText(s.focus, s.sim) : ""));
  if (work) {
    return (
      <div className="pointer-events-none absolute inset-x-0 bottom-10 flex justify-center">
        <p role="status" className="gui-frame-thin flex items-center gap-3 px-4 py-2 text-xl">
          {work.label} <KeyCap>Échap</KeyCap> annuler
        </p>
      </div>
    );
  }
  if (!focus || overlay || !text) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-10 flex justify-center">
      <p
        key={focus}
        role="status"
        className="gui-frame-thin animate-gui-rise flex items-center gap-3 px-4 py-2 text-xl"
      >
        <KeyCap>E</KeyCap>
        {text}
      </p>
    </div>
  );
}
