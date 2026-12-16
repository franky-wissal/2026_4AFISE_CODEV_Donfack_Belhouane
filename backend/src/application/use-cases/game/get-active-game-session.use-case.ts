import { Injectable } from '@nestjs/common';
import { IGameSessionRepository } from '@domain/repositories/i-game-session.repository';

@Injectable()
export class GetActiveGameSessionUseCase {
  constructor(private readonly gameSessionRepository: IGameSessionRepository) {}
  async execute(hotelId: string) {
    return this.gameSessionRepository.findActiveByHotelId(hotelId);
  }
}
