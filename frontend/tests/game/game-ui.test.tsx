import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GameUI } from "@/features/game/components/GameRoot";
import { DialogueBox } from "@/features/game/components/ui/DialogueBox";
import { GamePanel } from "@/features/game/components/ui/GamePanel";
import { PixelIcon } from "@/features/game/components/ui/PixelIcon";
import { createLocalEngine } from "@/features/game/sim/engine";
import { createSimState } from "@/features/game/sim/state";
import { createGameStore, type GameStore } from "@/features/game/state/gameStore";
import { GameStoreProvider } from "@/features/game/state/GameStoreContext";

vi.mock("@/features/game/components/GameViewport", () => ({ GameViewport: () => null }));

function setup(phase: "loading" | "title" | "playing" = "playing") {
  const store = createGameStore({ engine: createLocalEngine(createSimState(42)) });
  if (phase !== "loading") store.actions.ready({ director: "data:image/png;base64,AAAA" });
  if (phase === "playing") store.actions.start();
  const utils = render(
    <GameStoreProvider store={store}>
      <GameUI />
    </GameStoreProvider>,
  );
  return { store, ...utils };
}

const act$ = (fn: () => void) => act(() => fn());

const open = (store: GameStore, key: string) =>
  act$(() => {
    store.actions.setFocus(key);
    store.actions.interact();
  });

/** The first guest of the day reaches the counter. */
function guestAtDesk(store: GameStore): string {
  let guest;
  for (let i = 0; i < 600 && !guest; i++) {
    act$(() => store.actions.tick(1));
    guest = Object.values(store.getState().sim.guests).find((g) => g.state === "arriving");
  }
  if (!guest) throw new Error("no guest");
  act$(() => store.engine.guestAtDesk(guest.id));
  return guest.id;
}

beforeEach(() => window.localStorage.clear());

describe("screens", () => {
  it("shows the loading screen, then the title screen, then the HUD", async () => {
    const { store } = setup("loading");
    expect(screen.getByRole("progressbar", { name: "Préparation de l'hôtel" })).toBeInTheDocument();
    act$(() => store.actions.ready({}));
    expect(screen.getByRole("heading", { name: "HOTEL EMPIRE" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "JOUER" }));
    expect(store.getState().phase).toBe("playing");
    expect(screen.getByRole("region", { name: "Mission en cours" })).toBeInTheDocument();
  });

  it("offers to continue a saved game, or to start a new one", () => {
    const { store } = setup("playing");
    act$(() => store.actions.returnToTitle()); // saves
    expect(screen.getByRole("button", { name: "CONTINUER" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "NOUVELLE PARTIE" })).toBeInTheDocument();
  });
});

describe("HUD", () => {
  it("shows the real money, stars, clock and the first mission", () => {
    setup();
    const plate = screen.getByRole("region", { name: "Votre hôtel" });
    expect(screen.getByTestId("hud-money")).toHaveTextContent(/1\s500,00\s€/);
    expect(plate).toHaveTextContent("2 étoiles sur 5");
    expect(plate).toHaveTextContent("Niv. 1");
    expect(screen.getByRole("region", { name: "Heure de l'hôtel" })).toHaveTextContent("JOUR 1");
    expect(screen.getByTestId("hud-clock")).toHaveTextContent("07:00");
    expect(screen.getByRole("region", { name: "Mission en cours" })).toHaveTextContent("0/5");
    expect(screen.getByRole("region", { name: "Commandes" })).toBeInTheDocument();
  });

  it("updates the clock, the period and the speed", () => {
    const { store } = setup();
    act$(() => store.actions.tick(12 * 60));
    const clock = screen.getByRole("region", { name: "Heure de l'hôtel" });
    expect(clock).toHaveTextContent("19:00");
    expect(clock).toHaveTextContent("Soir");
    act$(() => store.actions.cycleSpeed());
    expect(clock).toHaveTextContent("×2");
  });

  it("lists what is waiting: a guest at the counter", () => {
    const { store } = setup();
    guestAtDesk(store);
    expect(screen.getByTestId("hud-duties")).toHaveTextContent(/comptoir/i);
  });

  it("shows the interaction prompt only near an object", () => {
    const { store } = setup();
    expect(screen.queryByText("Consulter le registre")).not.toBeInTheDocument();
    act$(() => store.actions.setFocus("static:ledger"));
    expect(screen.getByText("Consulter le registre")).toBeInTheDocument();
  });

  it("hides the controls hint when the setting is off", () => {
    const { store } = setup();
    act$(() => store.actions.updateSettings({ showControls: false }));
    expect(screen.queryByRole("region", { name: "Commandes" })).not.toBeInTheDocument();
  });
});

describe("check-in at the desk", () => {
  it("greets the guest, shows the room list with real states and assigns a clean room", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { store } = setup();
    const s = structuredClone(store.engine.getState());
    s.rooms["103"]!.status = "DIRTY";
    act$(() => store.engine.load(s));
    const guestId = guestAtDesk(store);
    const guest = store.getState().sim.guests[guestId]!;
    open(store, "desk");
    const dialog = screen.getByRole("dialog", { name: `Dialogue avec ${guest.name}` });
    expect(dialog).toBeInTheDocument();
    for (let i = 0; i < 4 && store.getState().overlay?.kind === "dialogue"; i++) {
      act$(() => store.actions.advanceDialogue());
    }
    const desk = screen.getByRole("dialog", { name: `Enregistrement de ${guest.name}` });
    expect(within(desk).getByRole("button", { name: /Chambre 103/ })).toBeDisabled();
    await userEvent.click(within(desk).getByRole("button", { name: /Chambre 101/ }));
    expect(store.getState().sim.rooms["101"]?.status).toBe("RESERVED");
    expect(store.getState().overlay).toBeNull();
    vi.useRealTimers();
  });

  it("renders nothing without a dialogue", () => {
    const store = createGameStore({ saves: false });
    const { container } = render(
      <GameStoreProvider store={store}>
        <DialogueBox />
        <GamePanel id="elevator" />
      </GameStoreProvider>,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("shows narrator messages without a portrait and advances on click", () => {
    const { store } = setup();
    open(store, "static:restaurant-door");
    const dialog = screen.getByRole("dialog", { name: "Message" });
    expect(dialog.querySelector("img")).toBeNull();
    fireEvent.click(dialog);
    expect(store.getState().overlay).toMatchObject({ kind: "dialogue", index: 1 });
  });
});

describe("management panels", () => {
  it.each([
    ["ledger", "Registre des réservations"],
    ["staff-board", "Planning du personnel"],
    ["office-computer", "Terminal de gestion — Finances"],
    ["notice-board", "Note de la direction"],
    ["guestbook", "Livre d'or"],
  ] as const)("opens the %s panel", async (id, title) => {
    const { store } = setup();
    open(store, `static:${id}`);
    expect(screen.getByRole("dialog", { name: title })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Fermer" }));
    expect(store.getState().overlay).toBeNull();
  });

  it("shows the real rooms in the ledger", () => {
    const { store } = setup();
    open(store, "static:ledger");
    const dialog = screen.getByRole("dialog", { name: "Registre des réservations" });
    expect(dialog).toHaveTextContent("101");
    expect(dialog).toHaveTextContent("104");
  });
});

describe("pause menu", () => {
  it("navigates with the arrow keys, opens controls and settings, and resumes", async () => {
    const { store } = setup();
    act$(() => store.actions.pause());
    const resume = screen.getByRole("button", { name: "Reprendre" });
    expect(resume).toHaveFocus();
    fireEvent.keyDown(resume, { key: "ArrowDown" });
    expect(screen.getByRole("button", { name: "Sauvegarder" })).toHaveFocus();
    fireEvent.keyDown(resume, { key: "ArrowUp" });
    fireEvent.keyDown(resume, { key: "ArrowUp" });
    expect(screen.getByRole("button", { name: "Sauvegarder et quitter" })).toHaveFocus();

    await userEvent.click(screen.getByRole("button", { name: "Commandes" }));
    expect(screen.getByRole("heading", { name: "COMMANDES" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Retour" }));

    await userEvent.click(screen.getByRole("button", { name: "Paramètres" }));
    const lighting = screen.getByRole("switch", { name: /Effets de lumière/ });
    expect(lighting).toHaveAttribute("aria-checked", "true");
    await userEvent.click(lighting);
    expect(store.getState().settings.lighting).toBe(false);
    await userEvent.click(screen.getByRole("button", { name: "Retour" }));

    await userEvent.click(screen.getByRole("button", { name: "Reprendre" }));
    expect(store.getState().overlay).toBeNull();
  });

  it("saves, then saves and returns to the title screen", async () => {
    const { store } = setup();
    act$(() => store.actions.pause());
    await userEvent.click(screen.getByRole("button", { name: "Sauvegarder" }));
    expect(store.getState().lastSavedAt).not.toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Sauvegarder et quitter" }));
    expect(store.getState().phase).toBe("title");
    expect(store.getState().hasSave).toBe(true);
  });
});

describe("toasts", () => {
  it("announces objectives and removes them after a few seconds", () => {
    vi.useFakeTimers();
    const { store } = setup();
    act$(() => store.actions.dismissToast(store.getState().toasts[0]?.id ?? -1));
    open(store, "static:ledger");
    expect(screen.getByText("Objectif accompli")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(8000);
    });
    expect(store.getState().toasts).toHaveLength(0);
    vi.useRealTimers();
  });
});

describe("pixel icons", () => {
  it("draws accessible icons when titled", () => {
    render(<PixelIcon name="coin" title="Pièce" />);
    expect(screen.getByRole("img", { name: "Pièce" })).toBeInTheDocument();
  });
});
