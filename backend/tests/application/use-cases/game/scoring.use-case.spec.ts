import { ScoringUseCase } from '@application/use-cases/game/scoring.use-case';
import { IGameSessionRepository } from '@domain/repositories/i-game-session.repository';
import { IGameSaveRepository } from '@domain/repositories/i-game-save.repository';
import { IHotelRepository } from '@domain/repositories/i-hotel.repository';

describe('ScoringUseCase', () => {
  it('should compute scoring metrics', async () => {
    const mockSessionRepository = {
      findActiveByHotelId: jest.fn().mockResolvedValue({
        id: 'session-1',
        score: 2500,
      }),
    } as unknown as IGameSessionRepository;

    const mockHotelRepository = {
      findById: jest.fn().mockResolvedValue({
        id: 'hotel-1',
        reputationScore: 85,
        budget: 50000,
      }),
    } as unknown as IHotelRepository;

    const useCase = new ScoringUseCase(
      mockSessionRepository,
      mockHotelRepository,
      { findByHotel: jest.fn().mockResolvedValue(null) } as unknown as IGameSaveRepository,
    );

    const result = await useCase.execute('hotel-1');

    expect(result.score).toBe(2500);
    expect(result.level).toBe(2) /* levels of the game: 1 500 then 4 000 points */;
    expect(result.reputationScore).toBe(85);
    expect(result.profitability).toBe(50000);
  });
});