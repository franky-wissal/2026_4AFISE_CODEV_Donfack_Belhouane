import { GameState } from '@domain/entities/game-state.entity';
import { createGameState } from '@domain/entities/game-state.entity';

describe('GameState Entity', () => {
  it('should create a valid game state', () => {
    const state = createGameState({
      hotelId: 'hotel-1',
    });

    expect(state.currentDay).toBe(1);
    expect(state.isPaused).toBe(false);
    expect(state.speedMultiplier).toBe(1.0);
  });

  it('should reject invalid speed multiplier', () => {
    expect(() =>
      createGameState({
        hotelId: 'hotel-1',
        speedMultiplier: 0,
      }),
    ).toThrow('Speed multiplier must be > 0');
  });

  it('should tick correctly', () => {
    const state = createGameState({
      hotelId: 'hotel-1',
    });

    const beforeTick = state.lastTickAt;
    state.tick();
    expect(state.lastTickAt.getTime()).toBeGreaterThanOrEqual(beforeTick.getTime());
  });
});