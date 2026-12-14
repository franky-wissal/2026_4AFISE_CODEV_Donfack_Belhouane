"use client";

import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";

/**
 * Vertical list of pixel buttons driven by the keyboard: ↑/↓ move, E / Entrée /
 * Espace choose. The first enabled button gets the focus when the list appears.
 */
export interface ChoiceItem {
  key: string;
  label: ReactNode;
  disabled?: boolean;
  hint?: string;
  onChoose: () => void;
}

export function ChoiceList({
  items,
  label,
  autoFocus = true,
}: {
  items: ChoiceItem[];
  label: string;
  autoFocus?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const signature = items.map((i) => `${i.key}:${i.disabled ? 0 : 1}`).join("|");

  useEffect(() => {
    if (!autoFocus) return;
    ref.current?.querySelector<HTMLButtonElement>("button:not([disabled])")?.focus();
  }, [autoFocus, signature]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const buttons = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not([disabled])"),
    );
    if (buttons.length === 0) return;
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const delta = event.key === "ArrowDown" ? 1 : -1;
      buttons[(index + delta + buttons.length) % buttons.length]?.focus();
    } else if ((event.key === "e" || event.key === "E") && !event.repeat && index >= 0) {
      event.preventDefault();
      event.stopPropagation();
      buttons[index]?.click();
    }
  };

  return (
    <div ref={ref} role="group" aria-label={label} onKeyDown={onKeyDown} className="space-y-2">
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          disabled={item.disabled}
          title={item.hint}
          className="gui-button justify-between text-left disabled:cursor-not-allowed disabled:opacity-45"
          onClick={item.onChoose}
        >
          <span className="flex-1">{item.label}</span>
          {item.hint ? <span className="ml-3 text-sm opacity-80">{item.hint}</span> : null}
        </button>
      ))}
    </div>
  );
}
