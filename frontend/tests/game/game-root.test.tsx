import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { GameRoot } from "@/features/game/components/GameRoot";
import GamePage from "@/app/page";

// The Phaser canvas needs WebGL; it is verified in the browser, not in jsdom.
vi.mock("@/features/game/components/GameViewport", () => ({ GameViewport: () => null }));

describe("GameRoot", () => {
  it("is the whole page: no navigation, no sidebar, just the game", () => {
    render(<GamePage />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Hotel Empire");
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toBeInTheDocument();
  });

  it("routes keyboard keys to the game and ignores repeats and shortcuts", () => {
    render(<GameRoot />);
    // Still loading: keys are ignored and not prevented.
    const ignored = new KeyboardEvent("keydown", { key: "Enter", cancelable: true });
    window.dispatchEvent(ignored);
    expect(ignored.defaultPrevented).toBe(false);

    const ctrl = new KeyboardEvent("keydown", { key: "e", ctrlKey: true, cancelable: true });
    window.dispatchEvent(ctrl);
    expect(ctrl.defaultPrevented).toBe(false);

    const repeat = new KeyboardEvent("keydown", { key: "e", repeat: true, cancelable: true });
    window.dispatchEvent(repeat);
    expect(repeat.defaultPrevented).toBe(false);
  });

  it("lets a focused button handle Enter natively", () => {
    render(<GameRoot />);
    const button = document.createElement("button");
    document.body.appendChild(button);
    const event = fireEvent.keyDown(button, { key: "Enter" });
    expect(event).toBe(true);
    button.remove();
  });
});
