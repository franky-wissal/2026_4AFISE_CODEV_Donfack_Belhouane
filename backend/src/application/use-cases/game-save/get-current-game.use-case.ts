import { Injectable, NotFoundException } from '@nestjs/common';
import type { GameSaveDto } from '@shared/dtos';
import { IGameSaveRepository } from '@domain/repositories/i-game-save.repository';
import { toGameSaveDto } from './game-save.dto';

@Injectable()
export class GetCurrentGameUseCase {
  constructor(private readonly saves: IGameSaveRepository) {}

  async execute(playerId: string): Promise<GameSaveDto> {
    const save = await this.saves.findActiveByPlayer(playerId);
    if (!save) throw new NotFoundException('No game in progress');
    return toGameSaveDto(save);
  }
}
