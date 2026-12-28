import { randomInt } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type { GameSaveDto } from '@shared/dtos';
import { stateChecksum } from '@shared/sim/commands';
import { createSimState } from '@shared/sim/state';
import { changedRows, projectHotel } from '@domain/entities/hotel-projection';
import { IGameSaveRepository } from '@domain/repositories/i-game-save.repository';
import { toGameSaveDto } from './game-save.dto';

/** New game: the server draws the seed and creates the hotel of day 1. */
@Injectable()
export class StartGameUseCase {
  constructor(private readonly saves: IGameSaveRepository) {}

  async execute(playerId: string): Promise<GameSaveDto> {
    const now = new Date();
    const hotelId = crypto.randomUUID();
    const state = createSimState(randomInt(2 ** 32));
    const save = await this.saves.create(
      {
        sessionId: crypto.randomUUID(),
        hotelId,
        playerId,
        startDate: now,
        revision: 0,
        checksum: stateChecksum(state),
        lastBatchId: null,
        state,
        client: null,
        savedAt: now,
      },
      changedRows(null, [projectHotel(hotelId, now, state)]),
    );
    return toGameSaveDto(save);
  }
}
