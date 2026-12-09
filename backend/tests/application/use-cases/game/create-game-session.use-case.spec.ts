import { CreateGameSessionUseCase } from '@application/use-cases/game/create-game-session.use-case';
import { IGameSessionRepository } from '@domain/repositories/i-game-session.repository';

describe('CreateGameSessionUseCase', () => {
  it('should create a game session', async () => {
    const mockRepository = {
      create: jest.fn().mockResolvedValue({
        id: 'session-1',
        hotelId: 'hotel-1',
        playerId: 'player-1',
        currentDay: 1,
        score: 0,
        isActive: true,
      }),
    } as unknown as IGameSessionRepository;

    const useCase = new CreateGameSessionUseCase(mockRepository);

    const result = await useCase.execute({
      hotelId: 'hotel-1',
      playerId: 'player-1',
    });

    expect(result).toBeDefined();
    expect(mockRepository.create).toHaveBeenCalledTimes(1);
  });
});