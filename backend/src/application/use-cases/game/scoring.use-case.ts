import { Injectable } from '@nestjs/common';
import { IGameSessionRepository } from '@domain/repositories/i-game-session.repository';
import { IHotelRepository } from '@domain/repositories/i-hotel.repository';

export interface ScoringResult {
  score: number;
  level: number;
  reputationScore: number;
  guestSatisfaction: number;
  profitability: number;
  dailyObjectivesCompleted: number;
}

@Injectable()
export class ScoringUseCase {
  constructor(
    private readonly gameSessionRepository: IGameSessionRepository,
    private readonly hotelRepository: IHotelRepository,
  ) {}

  async execute(hotelId: string): Promise<ScoringResult> {
    const session = await this.gameSessionRepository.findActiveByHotelId(hotelId);
    const hotel = await this.hotelRepository.findById(hotelId);

    const score = session?.score ?? 0;
    const level = Math.floor(score / 1000) + 1;
    const reputationScore = hotel?.reputationScore ?? 50;
    const guestSatisfaction = 78;
    const profitability = hotel?.budget ?? 0;
    const dailyObjectivesCompleted = 3;

    return { score, level, reputationScore, guestSatisfaction, profitability, dailyObjectivesCompleted };
  }
}