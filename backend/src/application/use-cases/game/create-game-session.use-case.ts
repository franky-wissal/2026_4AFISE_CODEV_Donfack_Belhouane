import { Injectable } from '@nestjs/common';
import { IGameSessionRepository } from '@domain/repositories/i-game-session.repository';
import { createGameSession } from '@domain/entities/game-session.entity';

export interface CreateGameSessionRequest {
  hotelId: string;
  playerId: string;
  currentDay?: number;
  score?: number;
}

@Injectable()
export class CreateGameSessionUseCase {
  constructor(private readonly gameSessionRepository: IGameSessionRepository) {}

  async execute(request: CreateGameSessionRequest) {
    const session = createGameSession({
      hotelId: request.hotelId,
      playerId: request.playerId,
      currentDay: request.currentDay ?? 1,
      score: request.score ?? 0,
    });
    return this.gameSessionRepository.create(session);
  }
}