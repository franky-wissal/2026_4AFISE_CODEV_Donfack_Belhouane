import { Injectable } from '@nestjs/common';
import type { ScoringResult } from '@shared/dtos';
import { levelFor, presentGuests } from '@shared/sim/model';
import type { SimState } from '@shared/sim/types';
import { IGameSaveRepository } from '@domain/repositories/i-game-save.repository';
import { IGameSessionRepository } from '@domain/repositories/i-game-session.repository';
import { IHotelRepository } from '@domain/repositories/i-hotel.repository';

/** Score of a hotel without a running game: nobody has rated it yet. */
const NEUTRAL_SATISFACTION = 50;

@Injectable()
export class ScoringUseCase {
  constructor(
    private readonly gameSessionRepository: IGameSessionRepository,
    private readonly hotelRepository: IHotelRepository,
    private readonly gameSaveRepository: IGameSaveRepository,
  ) {}

  async execute(hotelId: string): Promise<ScoringResult> {
    const state = (await this.gameSaveRepository.findByHotel(hotelId))?.state;
    if (state) {
      return {
        score: state.score,
        level: levelFor(state.score),
        reputationScore: state.reputation,
        guestSatisfaction: satisfactionOf(state),
        profitability: state.money,
        dailyObjectivesCompleted: state.objectives.filter((o) => o.done).length,
      };
    }
    const session = await this.gameSessionRepository.findActiveByHotelId(hotelId);
    const hotel = await this.hotelRepository.findById(hotelId);
    const score = session?.score ?? 0;
    return {
      score,
      level: levelFor(score),
      reputationScore: hotel?.reputationScore ?? 50,
      guestSatisfaction: NEUTRAL_SATISFACTION,
      profitability: hotel?.budget ?? 0,
      dailyObjectivesCompleted: 0,
    };
  }
}

/** Average of the guests in the hotel, else the last daily summary. */
function satisfactionOf(state: SimState): number {
  const values = presentGuests(state).map((g) => g.satisfaction);
  if (values.length === 0) return state.lastSummary?.satisfaction ?? NEUTRAL_SATISFACTION;
  return Math.round(values.reduce((sum, v) => sum + v, 0) / values.length);
}
