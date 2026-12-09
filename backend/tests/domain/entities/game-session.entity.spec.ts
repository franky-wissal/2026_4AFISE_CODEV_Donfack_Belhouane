import { GameSession } from '@domain/entities/game-session.entity';
import { createGameSession } from '@domain/entities/game-session.entity';

describe('GameSession Entity', () => {
  it('should create a valid game session', () => {
    const session = createGameSession({
      hotelId: 'hotel-1',
      playerId: 'player-1',
    });

    expect(session.currentDay).toBe(1);
    expect(session.score).toBe(0);
    expect(session.isActive).toBe(true);
  });

  it('should reject currentDay less than 1', () => {
    expect(() =>
      createGameSession({
        hotelId: 'hotel-1',
        playerId: 'player-1',
        currentDay: 0,
      }),
    ).toThrow('Current day must be >= 1');
  });

  it('should reject negative score', () => {
    expect(() =>
      createGameSession({
        hotelId: 'hotel-1',
        playerId: 'player-1',
        score: -100,
      }),
    ).toThrow('Score must be >= 0');
  });
});