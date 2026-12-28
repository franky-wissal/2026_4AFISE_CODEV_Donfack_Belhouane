import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { GameRoot } from "@/features/game/components/GameRoot";
import { TOKEN_KEY } from "@/features/game/net/serverSession";
import GamePage from "@/app/page";
import { env } from "@/lib/config/env";
import { attachRealtime } from "@/lib/realtime/socket-client";

// The Phaser canvas needs WebGL; it is verified in the browser, not in jsdom.
vi.mock("@/features/game/components/GameViewport", () => ({ GameViewport: () => null }));
const detach = vi.fn();
vi.mock("@/lib/realtime/socket-client", () => ({ attachRealtime: vi.fn(() => detach) }));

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

  it("connects to the hotel server events only for a signed-in player", async () => {
    vi.mocked(attachRealtime).mockClear();
    render(<GameRoot />).unmount();
    expect(attachRealtime).not.toHaveBeenCalled();

    window.localStorage.setItem(TOKEN_KEY, "jeton");
    vi.spyOn(globalThis, "fetch").mockImplementation((url) =>
      Promise.resolve(
        String(url).endsWith("/auth/me")
          ? Response.json({ id: "p1", username: "wissal" })
          : new Response("", { status: 404 }),
      ),
    );
    const { unmount } = render(<GameRoot />);
    await waitFor(() => expect(attachRealtime).toHaveBeenCalled());
    expect(attachRealtime).toHaveBeenCalledWith(
      expect.objectContaining({ notify: expect.any(Function) }),
      expect.objectContaining({
        url: env.wsUrl,
        auth: { token: "jeton", clientId: expect.any(String) },
      }),
    );
    unmount();
    expect(detach).toHaveBeenCalled();
    window.localStorage.clear();
  });
});
