"use client";

import { useEffect, useState } from "react";
import { CHARACTERS } from "../../content/interactables";
import { useGameState, useGameStore } from "../../state/GameStoreContext";
import { ChoiceList } from "./ChoiceList";
import { KeyCap } from "./KeyCap";

const CHARS_PER_SECOND = 60;
const PORTRAITS: Record<string, string> = { clara: "receptionist" };

/**
 * Bottom dialogue box with typewriter text. E / Entrée / Espace continue; on
 * the last line, choices (if any) are picked with ↑/↓ and E.
 */
export function DialogueBox() {
  const store = useGameStore();
  const overlay = useGameState((s) => s.overlay);
  const portraits = useGameState((s) => s.portraits);
  const line = overlay?.kind === "dialogue" ? overlay.lines[overlay.index] : undefined;
  const text = line?.text ?? "";
  const [shown, setShown] = useState(0);

  useEffect(() => {
    setShown(0);
    if (!text) return;
    const started = performance.now();
    const timer = window.setInterval(() => {
      const count = Math.floor(((performance.now() - started) / 1000) * CHARS_PER_SECOND);
      setShown(Math.min(text.length, count));
      if (count >= text.length) window.clearInterval(timer);
    }, 16);
    return () => window.clearInterval(timer);
  }, [text]);

  if (overlay?.kind !== "dialogue" || !line) return null;
  const character = line.speaker && line.speaker !== "narrator" ? CHARACTERS[line.speaker] : null;
  const speaker = character ?? (line.name ? { name: line.name, role: line.role ?? "" } : null);
  const portraitKey = line.portrait ?? (line.speaker ? PORTRAITS[line.speaker] : undefined);
  const portrait = portraitKey ? portraits[portraitKey] : undefined;
  const last = overlay.index === overlay.lines.length - 1;
  const choices = last ? (overlay.choices ?? []) : [];

  return (
    <div className="absolute inset-x-0 bottom-8 flex justify-center px-4">
      <section
        role="dialog"
        aria-label={speaker ? `Dialogue avec ${speaker.name}` : "Message"}
        className="gui-frame animate-gui-rise flex w-full max-w-3xl gap-4 px-5 py-4"
        onClick={() => {
          if (choices.length === 0) store.actions.advanceDialogue();
        }}
      >
        {portrait ? (
          <div className="relative size-24 flex-none overflow-hidden bg-teal shadow-[0_0_0_2px_#1b1422,0_0_0_4px_#94702f]">
            {/* eslint-disable-next-line @next/next/no-img-element -- generated data URL */}
            <img
              src={portrait}
              alt=""
              className="pixelated absolute left-1/2 top-1 w-[64px] max-w-none -translate-x-1/2"
              style={{ height: 104 }}
            />
          </div>
        ) : null}
        <div className="min-w-0 flex-1">
          {speaker ? (
            <p className="font-title text-[11px] text-gold-light">
              {speaker.name}
              <span className="ml-2 font-pixel text-sm text-cream/60">{speaker.role}</span>
            </p>
          ) : null}
          <p className="mt-1 min-h-[3.5rem] text-2xl leading-7 text-cream" aria-live="polite">
            <span className="sr-only">{text}</span>
            <span aria-hidden="true">{text.slice(0, shown)}</span>
          </p>
          {choices.length > 0 ? (
            <div className="mt-3">
              <ChoiceList
                label="Réponses"
                items={choices.map((choice, i) => ({
                  key: `${i}-${choice.label}`,
                  label: choice.label,
                  disabled: Boolean(choice.disabled),
                  hint: choice.disabled,
                  onChoose: () => store.actions.choose(i),
                }))}
              />
            </div>
          ) : (
            <p className="mt-2 flex items-center justify-end gap-2 text-sm text-cream/70">
              <KeyCap>E</KeyCap>
              <span className="animate-gui-blink">{last ? "Terminer" : "Continuer ▼"}</span>
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
