import { createHttpClient } from "@/lib/api/http-client";
import { tokenStore } from "@/lib/api/token-provider";
import type { GameSaveDto, PlayCommandsDto } from "@/lib/shared";
import { applyCommand, parseCommand, stateChecksum } from "@shared/sim/commands";
import { createLocalEngine } from "@shared/sim/engine";
import { createSimState } from "@shared/sim/state";

/**
 * Hotel server in memory: same protocol as the backend, replaying the commands
 * with the real engine. `down` cuts the network, `status` forces an answer.
 */
export function createFakeServer(seed = 42) {
  const server = {
    down: false,
    status: null as number | null,
    batches: [] as PlayCommandsDto[],
    save: null as GameSaveDto | null,
    /** The answer of the next batch is lost after it was applied. */
    loseAnswer: false,
    client: createHttpClient({
      baseUrl: "http://hotel.test/api",
      timeoutMs: 1000,
      tokenProvider: tokenStore,
      fetchImpl: ((url: string, init: RequestInit) => handle(url, init)) as typeof fetch,
    }),
  };
  let lastBatch: string | null = null;

  const answer = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "content-type": "application/json" },
    });
  const refuse = (status: number) =>
    answer(status, { error: { code: status === 409 ? "CONFLICT" : "UNAUTHORIZED", message: "x" } });

  async function handle(url: string, init: RequestInit): Promise<Response> {
    if (server.down) throw new TypeError("offline");
    const path = new URL(url).pathname.replace("/api", "");
    const body = init.body ? (JSON.parse(String(init.body)) as unknown) : undefined;
    if (path === "/auth/login" || path === "/auth/register") {
      if (server.status) return refuse(server.status);
      const { username } = body as { username: string };
      return answer(200, { token: "jeton", player: { id: "p1", username } });
    }
    const headers = init.headers as Record<string, string>;
    if (headers.Authorization !== "Bearer jeton" || server.status === 401) return refuse(401);
    if (path === "/auth/me") return answer(200, { id: "p1", username: "wissal" });
    if (path === "/game-saves") {
      const state = createSimState(seed);
      server.save = {
        sessionId: `s${(server.batches.length + 1).toString()}`,
        hotelId: "h1",
        revision: 0,
        checksum: stateChecksum(state),
        state,
        client: null,
        savedAt: "2026-12-28T10:00:00.000Z",
      };
      return answer(201, server.save);
    }
    if (path === "/game-saves/current")
      return server.save ? answer(200, server.save) : answer(404, {});
    if (path.endsWith("/commands") && server.save) {
      const batch = body as PlayCommandsDto;
      server.batches.push(batch);
      const { save } = server;
      const result = () =>
        answer(200, {
          revision: server.save!.revision,
          checksum: server.save!.checksum,
          savedAt: server.save!.savedAt,
        });
      if (batch.batchId === lastBatch) return result();
      if (batch.revision !== save.revision) return refuse(409);
      const engine = createLocalEngine(JSON.parse(JSON.stringify(save.state)) as typeof save.state);
      for (const raw of batch.commands) applyCommand(engine, parseCommand(raw)!);
      const state = engine.getState();
      const checksum = stateChecksum(state);
      if (batch.checksum && batch.checksum !== checksum) return refuse(409);
      lastBatch = batch.batchId;
      server.save = {
        ...save,
        state,
        checksum,
        revision: save.revision + 1,
        client: batch.client ?? save.client,
      };
      if (server.loseAnswer) {
        server.loseAnswer = false;
        throw new TypeError("connection reset");
      }
      return result();
    }
    return answer(404, {});
  }
  return server;
}
