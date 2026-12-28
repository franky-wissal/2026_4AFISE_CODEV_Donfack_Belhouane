import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { GameClientData, PlayCommandsResult } from '@shared/dtos';
import {
  applyCommand,
  MAX_COMMANDS_PER_BATCH,
  parseCommand,
  stateChecksum,
  type GameCommand,
} from '@shared/sim/commands';
import { createLocalEngine } from '@shared/sim/engine';
import type { SimEvent, SimState } from '@shared/sim/types';
import { IGameEventPublisher, type GameNotification } from '@application/ports/game-events.port';
import {
  changedRows,
  gameDate,
  projectHotel,
  taskRow,
  type HotelProjection,
} from '@domain/entities/hotel-projection';
import { IGameSaveRepository, type GameSave } from '@domain/repositories/i-game-save.repository';

export interface PlayCommandsRequest {
  sessionId: string;
  playerId: string;
  batchId: string;
  revision: number;
  commands: unknown[];
  checksum?: string;
  client?: GameClientData;
  /** Client that sent the batch (not notified of its own changes). */
  origin: string | null;
}

/**
 * Replays the commands of the player on the stored state. The server never
 * trusts a state, an amount or a score sent by the browser: it computes them.
 */
@Injectable()
export class PlayCommandsUseCase {
  constructor(
    private readonly saves: IGameSaveRepository,
    private readonly publisher: IGameEventPublisher,
  ) {}

  async execute(request: PlayCommandsRequest): Promise<PlayCommandsResult> {
    const save = await this.saves.findBySession(request.sessionId);
    if (!save) throw new NotFoundException(`Game ${request.sessionId} not found`);
    if (save.playerId !== request.playerId) throw new ForbiddenException('Not your game');

    // The answer to this batch was lost: it is already applied.
    if (save.lastBatchId === request.batchId) return this.result(save);
    if (save.revision !== request.revision) {
      throw new ConflictException(`Game is at revision ${save.revision}`);
    }

    const { state, steps, notifications } = this.replay(save, this.parse(request.commands));
    const checksum = stateChecksum(state);
    if (request.checksum !== undefined && request.checksum !== checksum) {
      throw new ConflictException('The game of the browser differs from the server');
    }

    const committed = await this.saves.commit(
      {
        ...save,
        state,
        checksum,
        revision: save.revision + 1,
        lastBatchId: request.batchId,
        client: request.client ?? save.client,
        savedAt: new Date(),
      },
      save.revision,
      changedRows(projectHotel(save.hotelId, save.startDate, save.state), steps),
    );
    if (!committed) throw new ConflictException('Game saved by another device meanwhile');

    this.publisher.saved(
      save.playerId,
      {
        sessionId: save.sessionId,
        revision: committed.revision,
        day: state.day,
        minute: state.minute,
      },
      notifications,
      request.origin,
    );
    return this.result(committed);
  }

  private result(save: GameSave): PlayCommandsResult {
    return {
      revision: save.revision,
      checksum: save.checksum,
      savedAt: save.savedAt.toISOString(),
    };
  }

  private parse(values: unknown[]): GameCommand[] {
    if (values.length > MAX_COMMANDS_PER_BATCH) {
      throw new BadRequestException(`At most ${MAX_COMMANDS_PER_BATCH} commands per batch`);
    }
    return values.map((value, i) => {
      const command = parseCommand(value);
      if (!command) throw new BadRequestException(`Invalid command at index ${i}`);
      return command;
    });
  }

  private replay(save: GameSave, commands: GameCommand[]) {
    const { hotelId, startDate } = save;
    const engine = createLocalEngine(save.state);
    const notifications: GameNotification[] = [];
    const steps: HotelProjection[] = [];
    const tasks = new Map<string, HotelProjection['tasks'][number]>();
    engine.onEvent((event) => {
      const notification = describe(event, engine.getState(), startDate);
      if (notification) notifications.push(notification);
    });

    for (const command of commands) {
      const before = engine.getState();
      // The night erases the guests gone and the accounts of the day: keep them.
      if (command.name === 'startNextDay') steps.push(projectHotel(hotelId, startDate, before));
      applyCommand(engine, command);
      const after = engine.getState();
      if (after === before) continue;
      for (const employee of Object.values(before.staff)) {
        const task = employee.task;
        const now = after.staff[employee.id]?.task;
        if (!task || (now && now.kind === task.kind && now.until === task.until)) continue;
        const row = taskRow(
          hotelId,
          startDate,
          employee,
          task,
          gameDate(startDate, after.day, after.minute),
        );
        tasks.set(row.id, row);
      }
    }

    const state = engine.getState();
    const last = projectHotel(hotelId, startDate, state);
    const finished = [...tasks.values()];
    steps.push({ ...last, tasks: [...last.tasks, ...finished] });
    return { state, steps, notifications };
  }
}

/** Event of the engine → notification of the real-time protocol (null: not sent). */
function describe(event: SimEvent, s: SimState, startDate: Date): GameNotification | null {
  switch (event.type) {
    case 'checked-in':
      return {
        type: 'guest.checked-in',
        guestName: s.guests[event.guestId]?.name,
        roomNumber: event.roomId,
      };
    case 'checked-out':
      return {
        type: 'guest.checked-out',
        guestName: s.guests[event.guestId]?.name,
        roomNumber: event.roomId,
      };
    case 'random-event':
      return { type: 'random-event.triggered', eventType: event.kind, description: event.text };
    case 'day-summary':
      return {
        type: 'day.closed',
        date: gameDate(startDate, event.day).toISOString().slice(0, 10),
      };
    default:
      return null;
  }
}
