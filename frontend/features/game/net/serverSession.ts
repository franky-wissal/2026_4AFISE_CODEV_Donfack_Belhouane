import { endpoints, buildPath } from "@/lib/api/endpoints";
import { ApiError, isApiError } from "@/lib/api/errors";
import { httpClient, type HttpClient } from "@/lib/api/http-client";
import { setAccessToken } from "@/lib/api/token-provider";
import type {
  AuthResult,
  GameClientData,
  GameSaveDto,
  PlayCommandsDto,
  PlayCommandsResult,
  PlayerDto,
} from "@/lib/shared";
import { MAX_COMMANDS_PER_BATCH, type GameCommand } from "@shared/sim/commands";

/**
 * Game played on the hotel server (docs/api-contracts.md §4.16–4.17).
 *
 * The game runs on the local copy of the engine, so it never waits for the
 * network. Every command is queued here and sent in batches; the backend
 * replays them on its own state, which is the reference. A refused batch means
 * that the local copy is wrong: the state of the server is loaded again.
 */
export const TOKEN_KEY = "hotel-empire:token:v1";
const FLUSH_DELAY_MS = 2_000;
const MAX_RETRY_DELAY_MS = 30_000;
const CLAIM_ATTEMPTS = 5;

export type SyncStatus = "saved" | "saving" | "offline";

export interface SessionHost {
  /** Checksum of the local state (after every queued command). */
  checksum(): string;
  /** Position, mission and speed, stored with the game. */
  client(): GameClientData;
  onSync(status: SyncStatus, savedAt?: string): void;
  /** The server refused the local copy: play on from this state. */
  onReload(save: GameSaveDto): void;
  /** The local copy must stop. */
  onStopped(reason: "other-device" | "signed-out"): void;
}

export interface ServerSessionOptions {
  client?: HttpClient;
  storage?: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null;
  flushDelayMs?: number;
}

function browserStorage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

/** crypto.randomUUID needs a secure context (https or localhost); this does not. */
function uuid(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join("-");
}

const statusOf = (error: unknown) => (isApiError(error) ? error.status : 0);

export function createServerSession(options: ServerSessionOptions = {}) {
  const http = options.client ?? httpClient;
  const storage = options.storage === undefined ? browserStorage() : options.storage;
  const flushDelay = options.flushDelayMs ?? FLUSH_DELAY_MS;
  const clientId = uuid();
  const headers = { "X-Client-Id": clientId };

  let host: SessionHost | null = null;
  let token: string | null = null;
  let game: { sessionId: string; hotelId: string; revision: number } | null = null;
  let queue: GameCommand[] = [];
  /** Batch sent but not confirmed: always sent again as is (same batchId). */
  let pending: PlayCommandsDto | null = null;
  let running: Promise<boolean> | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let failures = 0;

  const setToken = (next: string | null) => {
    token = next;
    setAccessToken(next);
    if (next) storage?.setItem(TOKEN_KEY, next);
    else storage?.removeItem(TOKEN_KEY);
  };

  const detach = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    game = null;
    queue = [];
    pending = null;
    failures = 0;
  };

  const stop = (reason: "other-device" | "signed-out") => {
    detach();
    if (reason === "signed-out") setToken(null);
    host?.onStopped(reason);
  };

  const schedule = (delay: number) => {
    timer ??= setTimeout(() => {
      timer = null;
      void flush();
    }, delay);
  };

  const attach = (save: GameSaveDto): GameSaveDto => {
    detach();
    game = { sessionId: save.sessionId, hotelId: save.hotelId, revision: save.revision };
    host?.onSync("saved", save.savedAt);
    return save;
  };

  const nextBatch = (): PlayCommandsDto | null => {
    if (pending || !game) return pending;
    const commands = queue.splice(0, MAX_COMMANDS_PER_BATCH);
    pending = {
      batchId: uuid(),
      revision: game.revision,
      commands,
      // Only the last batch leads to the state currently on screen.
      ...(queue.length === 0 ? { checksum: host?.checksum() } : {}),
      client: host?.client(),
    };
    return pending;
  };

  const send = (batch: PlayCommandsDto, sessionId: string, keepalive = false) =>
    http.request<PlayCommandsResult>({
      method: endpoints.gameSaves.play.method,
      path: buildPath(endpoints.gameSaves.play.path, { id: sessionId }),
      body: batch,
      headers,
      keepalive,
    });

  const fetchCurrent = async (): Promise<GameSaveDto | null> => {
    try {
      return await http.request<GameSaveDto>({ path: endpoints.gameSaves.current.path });
    } catch (error) {
      if (statusOf(error) === 404) return null;
      throw error;
    }
  };

  /**
   * Takes the game over: an empty batch makes the revision of any other device
   * out of date, so the last device that opens a game is the one that plays.
   */
  const claim = async (save: GameSaveDto): Promise<GameSaveDto> => {
    const batch = { batchId: uuid(), revision: save.revision, commands: [] };
    const { revision, savedAt } = await send(batch, save.sessionId);
    return { ...save, revision, savedAt };
  };

  /** 409: either the game moved on elsewhere, or the local copy is wrong. */
  const recover = async (played: NonNullable<typeof game>) => {
    const save = await fetchCurrent();
    if (game !== played) return;
    if (!save || save.sessionId !== played.sessionId || save.revision !== played.revision) {
      stop("other-device");
      return;
    }
    host?.onReload(attach(save));
  };

  /** Sends everything that is queued. False when something could not be sent. */
  const sendAll = async (): Promise<boolean> => {
    while (game && (pending || queue.length > 0)) {
      const played = game;
      const batch = nextBatch();
      if (!batch) return true;
      host?.onSync("saving");
      try {
        const result = await send(batch, played.sessionId);
        if (game !== played) return true;
        played.revision = result.revision;
        pending = null;
        failures = 0;
        host?.onSync("saved", result.savedAt);
      } catch (error) {
        if (game !== played) return true;
        const status = statusOf(error);
        if (status === 401) {
          stop("signed-out");
          return false;
        }
        if (status >= 400 && status < 500) {
          try {
            await recover(played);
            return false;
          } catch {
            // Server lost meanwhile: the same batch is tried again below.
          }
        }
        if (game !== played) return false;
        failures += 1;
        host?.onSync("offline");
        schedule(Math.min(MAX_RETRY_DELAY_MS, flushDelay * 2 ** failures));
        return false;
      }
    }
    return true;
  };

  const flush = (): Promise<boolean> => {
    running ??= sendAll().finally(() => {
      running = null;
    });
    return running;
  };

  const authenticate = async (path: string, username: string, password: string) => {
    const result = await http.request<AuthResult>({
      method: "POST",
      path,
      body: { username: username.trim(), password },
    });
    setToken(result.token);
    return result.player;
  };

  return {
    clientId,
    token: () => token,
    /** The hotel being played, for the read-only views of the server. */
    hotelId: () => game?.hotelId ?? null,

    bind(next: SessionHost) {
      host = next;
    },

    login: (username: string, password: string): Promise<PlayerDto> =>
      authenticate(endpoints.auth.login.path, username, password),
    register: (username: string, password: string): Promise<PlayerDto> =>
      authenticate(endpoints.auth.register.path, username, password),

    /** Player of the token kept by this browser, or null. */
    async restore(): Promise<PlayerDto | null> {
      const stored = storage?.getItem(TOKEN_KEY);
      if (!stored) return null;
      setToken(stored);
      try {
        return await http.request<PlayerDto>({ path: endpoints.auth.me.path });
      } catch (error) {
        if (statusOf(error) === 401) {
          setToken(null);
          return null;
        }
        // Without a network the token may still be good: keep it for next time.
        token = null;
        setAccessToken(null);
        throw error;
      }
    },

    async logout(): Promise<void> {
      // Offline, leaving would lose the last actions: the caller shows the error.
      if (!(await flush()) && game) {
        throw new ApiError({ status: 0, code: "NETWORK_ERROR", message: "Actions non envoyées." });
      }
      detach();
      setToken(null);
    },

    /** The server refused the token. */
    forget() {
      detach();
      setToken(null);
    },

    async hasGame(): Promise<boolean> {
      return (await fetchCurrent()) !== null;
    },

    async startNew(): Promise<GameSaveDto> {
      const save = await http.request<GameSaveDto>({
        method: "POST",
        path: endpoints.gameSaves.create.path,
        headers,
      });
      return attach(save);
    },

    /** Game stored by the server; null when there is none. Unsent commands go first. */
    async resume(): Promise<GameSaveDto | null> {
      const synced = await flush();
      if (!synced && game) {
        throw new ApiError({ status: 0, code: "NETWORK_ERROR", message: "Actions non envoyées." });
      }
      for (let attempt = 1; ; attempt++) {
        const save = await fetchCurrent();
        if (!save) return null;
        try {
          return attach(await claim(save));
        } catch (error) {
          // The other device saved in between: read the game again.
          if (statusOf(error) !== 409 || attempt === CLAIM_ATTEMPTS) throw error;
        }
      }
    },

    record(command: GameCommand) {
      if (!game) return;
      queue.push(command);
      schedule(flushDelay);
    },

    flush,

    /** The page closes: last chance, without waiting for the answer. */
    flushOnExit() {
      if (!game || (!pending && queue.length === 0)) return;
      const batch = nextBatch();
      if (batch) void send(batch, game.sessionId, true).catch(() => undefined);
    },

    /** Another client of the same player saved a game (Socket.IO). */
    remoteChange(update: { sessionId: string; revision: number }) {
      if (!game) return;
      if (update.sessionId !== game.sessionId || update.revision > game.revision) {
        stop("other-device");
      }
    },
  };
}

export type ServerSession = ReturnType<typeof createServerSession>;
