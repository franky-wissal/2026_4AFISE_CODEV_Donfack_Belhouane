import type { ReactNode } from "react";

/** A keyboard key drawn as a pixel keycap. */
export function KeyCap({ children }: { children: ReactNode }) {
  return <kbd className="gui-key">{children}</kbd>;
}
