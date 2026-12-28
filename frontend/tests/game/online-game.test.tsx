import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GameUI } from "@/features/game/components/GameRoot";
import { createServerSession, TOKEN_KEY } from "@/features/game/net/serverSession";
import { SAVE_KEY } from "@/features/game/save/saveGame";
import { createGameStore } from "@/features/game/state/gameStore";
import { GameStoreProvider } from "@/features/game/state/GameStoreContext";
import { setAccessToken } from "@/lib/api/token-provider";
import { stateChecksum } from "@shared/sim/commands";
import { createFakeServer } from "./support/fakeServer";

vi.mock("@/features/game/components/GameViewport", () => ({ GameViewport: () => null }));

function device(server: ReturnType<typeof createFakeServer>, flushDelayMs = 5) {
  const session = createServerSession({ client: server.client, flushDelayMs });
  const store = createGameStore({ session });
  store.actions.ready({});
  return { session, store };
}

/** A signed-in player with a new online game. */
async function playing(flushDelayMs?: number) {
  const server = createFakeServer();
  const { session, store } = device(server, flushDelayMs);
  expect(await store.actions.signIn("register", "wissal", "motdepasse")).toBeNull();
  store.actions.start();
  await vi.waitFor(() => expect(store.getState().phase).toBe("playing"));
  return { server, session, store };
}

const titles = (store: ReturnType<typeof createGameStore>) =>
  store.getState().toasts.map((t) => t.title);

beforeEach(() => {
  window.localStorage.clear();
  setAccessToken(null);
});

describe("online game", () => {
  it("plays on the state of the server and saves every action there", async () => {
    const { server, session, store } = await playing();
    expect(store.getState().hasSave).toBe(true);
    expect(store.serverHotelId()).toBe("h1");
    for (let i = 0; i < 90; i++) store.actions.tick(1);
    store.actions.reportPlayer(120, 80);
    store.actions.buyStock("amenities");
    expect(await session.flush()).toBe(true);

    expect(server.save!.checksum).toBe(stateChecksum(store.engine.getState()));
    expect(server.save!.state.minute).toBe(store.getState().minute);
    expect(server.save!.client).toMatchObject({ player: { x: 120, y: 80 }, speed: 1 });
    expect(store.getState().sync).toBe("saved");
    // The demo save of this browser is not touched.
    expect(window.localStorage.getItem(SAVE_KEY)).toBeNull();
  });

  it("resumes on another device with the same account", async () => {
    const { server, store } = await playing();
    for (let i = 0; i < 40; i++) store.actions.tick(1);
    store.actions.returnToTitle();

    const other = device(server);
    await other.store.actions.restoreAccount();
    expect(other.store.getState()).toMatchObject({ account: { id: "p1" }, hasSave: true });
    await vi.waitFor(() => expect(server.save!.state.minute).toBe(store.getState().minute));
    other.store.actions.continueGame();
    await vi.waitFor(() => expect(other.store.getState().phase).toBe("playing"));
    expect(other.store.getState().minute).toBe(store.getState().minute);
    expect(titles(other.store)).toContain("Partie chargée");

    // The device that opened the game last plays; the first one has to stop.
    store.actions.continueGame();
    await vi.waitFor(() => expect(store.getState().phase).toBe("playing"));
    other.store.actions.tick(1);
    await other.session.flush();
    expect(other.store.getState().phase).toBe("title");
  });

  it("keeps playing without a network and sends the same batch again", async () => {
    const { server, session, store } = await playing();
    server.down = true;
    store.actions.tick(5);
    expect(await session.flush()).toBe(false);
    expect(store.getState().sync).toBe("offline");
    store.actions.tick(5);
    server.down = false;
    await vi.waitFor(() => expect(store.getState().sync).toBe("saved"));
    expect(server.save!.checksum).toBe(stateChecksum(store.engine.getState()));
  });

  it("applies a batch once when its answer was lost", async () => {
    const { server, session, store } = await playing();
    server.loseAnswer = true;
    store.actions.tick(5);
    expect(await session.flush()).toBe(false);
    await vi.waitFor(() => expect(store.getState().sync).toBe("saved"));
    expect(server.batches[0]!.batchId).toBe(server.batches[1]!.batchId);
    expect(server.save!.revision).toBe(1);
    expect(server.save!.checksum).toBe(stateChecksum(store.engine.getState()));
  });

  it("goes back to the state of the server when the browser cheats", async () => {
    const { server, session, store } = await playing();
    store.engine.load({ ...store.engine.getState(), money: 99_999_999 });
    store.actions.tick(1);
    expect(await session.flush()).toBe(false);
    expect(store.getState().sim.money).toBe(server.save!.state.money);
    expect(titles(store)).toContain("Partie resynchronisée");
    store.actions.tick(1);
    expect(await session.flush()).toBe(true);
  });

  it("stops when the game goes on elsewhere", async () => {
    const { server, session, store } = await playing();
    session.remoteChange({ sessionId: server.save!.sessionId, revision: 0 });
    expect(store.getState().phase).toBe("playing");
    session.remoteChange({ sessionId: server.save!.sessionId, revision: 3 });
    expect(store.getState().phase).toBe("title");
    expect(titles(store)).toContain("Partie ouverte ailleurs");
    session.remoteChange({ sessionId: "x", revision: 9 }); // nothing is played any more

    store.actions.continueGame();
    await vi.waitFor(() => expect(store.getState().phase).toBe("playing"));
    server.save = { ...server.save!, revision: 7 };
    store.actions.tick(1);
    await session.flush();
    expect(store.getState().phase).toBe("title");
  });

  it("asks to sign in again when the token has expired", async () => {
    const { server, session, store } = await playing();
    server.status = 401;
    store.actions.tick(1);
    await session.flush();
    expect(store.getState()).toMatchObject({ phase: "title", account: null });
    expect(window.localStorage.getItem(TOKEN_KEY)).toBeNull();
  });

  it("sends the last actions when the tab is closed", async () => {
    const { server, session, store } = await playing(60_000);
    session.flushOnExit();
    expect(server.batches).toHaveLength(0);
    store.actions.tick(3);
    session.flushOnExit();
    await vi.waitFor(() => expect(server.save!.revision).toBe(1));
  });

  it("tells when saving by hand works or not", async () => {
    const { server, store } = await playing(60_000);
    store.actions.tick(1);
    expect(store.actions.saveNow()).toBe(true);
    await vi.waitFor(() => expect(titles(store)).toContain("Sauvegarde"));
    server.down = true;
    store.actions.tick(1);
    store.actions.returnToTitle();
    await vi.waitFor(() => expect(store.getState().sync).toBe("offline"));
    store.actions.continueGame();
    await vi.waitFor(() => expect(store.getState().busy).toBe(false));
    expect(store.getState().phase).toBe("title");
    await store.actions.logout(); // refused: the last action would be lost
    expect(store.getState().account).not.toBeNull();
  });
});

describe("account form", () => {
  it("creates an account, shows refusals and signs out", async () => {
    const server = createFakeServer();
    const { store } = device(server);
    render(
      <GameStoreProvider store={store}>
        <GameUI />
      </GameStoreProvider>,
    );
    const windowKeys = vi.fn();
    window.addEventListener("keydown", windowKeys);
    await userEvent.click(screen.getByRole("button", { name: /Se connecter pour jouer/ }));
    windowKeys.mockClear();
    await userEvent.type(screen.getByLabelText("Pseudo"), "wissal");
    await userEvent.type(screen.getByLabelText("Mot de passe"), "motdepasse");
    expect(windowKeys).not.toHaveBeenCalled(); // typing never plays the game
    window.removeEventListener("keydown", windowKeys);

    server.status = 401;
    await userEvent.click(screen.getByRole("button", { name: "Se connecter" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Pseudo ou mot de passe incorrect.");
    await userEvent.click(screen.getByRole("button", { name: "Créer un compte" }));
    server.status = 409;
    await userEvent.click(screen.getByRole("button", { name: "Créer mon compte" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Ce pseudo est déjà pris.");
    server.status = null;
    server.down = true;
    await userEvent.click(screen.getByRole("button", { name: "Créer mon compte" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/joindre le serveur/));
    server.down = false;
    await userEvent.click(screen.getByRole("button", { name: "Créer mon compte" }));
    expect(await screen.findByText("wissal")).toBeInTheDocument();
    expect(screen.getByText(/Partie en ligne/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Se déconnecter" }));
    await waitFor(() => expect(store.getState().account).toBeNull());
    act(() => store.actions.start());
    expect(screen.getByText(/Mode démo/)).toBeInTheDocument();
  });

  it("reports a server that cannot be reached at startup, demo mode still works", async () => {
    window.localStorage.setItem(TOKEN_KEY, "jeton");
    const server = createFakeServer();
    server.down = true;
    const { store } = device(server);
    await store.actions.restoreAccount();
    expect(titles(store)).toContain("Serveur de l'hôtel");
    expect(window.localStorage.getItem(TOKEN_KEY)).toBe("jeton");
    store.actions.start();
    expect(store.getState().phase).toBe("playing");
  });
});
