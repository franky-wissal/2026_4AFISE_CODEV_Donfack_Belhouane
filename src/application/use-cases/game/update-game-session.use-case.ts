import { Injectable, NotFoundException } from '@nestjs/common';
import { IGameSessionRepository } from '@domain/repositories/i-game-session.repository';

export interface UpdateGameSessionRequest {
  id: string;
  currentDay?: number;
  score?: number;
  isActive?: boolean;
}

@Injectable()
export class UpdateGameSessionUseCase {
  constructor(private readonly gameSessionRepository: IGameSessionRepository) {}

  async execute(request: UpdateGameSessionRequest) {
    const session = await this.gameSessionRepository.findById(request.id);
    if (!session) {
      throw new NotFoundException(`Game session ${request.id} not found`);
    }

    if (request.currentDay !== undefined) session.currentDay = request.currentDay;
    if (request.score !== undefined) session.score = request.score;
    if (request.isActive !== undefined) session.isActive = request.isActive;
    session.updatedAt = new Date();

    return this.gameSessionRepository.update(session);
  }
}