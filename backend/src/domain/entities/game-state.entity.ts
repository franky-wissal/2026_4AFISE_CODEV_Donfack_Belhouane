import { DomainValidationError } from '../errors/domain.error';
import type { EntityId } from '@shared/enums';

export class GameState {
  constructor(
    public readonly id: EntityId,
    public hotelId: EntityId,
    public currentDay: number,
    public currentTime: Date,
    public isPaused: boolean,
    public speedMultiplier: number,
    public lastTickAt: Date,
    public readonly createdAt: Date,
    public updatedAt: Date,
  ) {
    this.validate();
  }

  private validate(): void {
    if (this.currentDay < 1) {
      throw new DomainValidationError('Current day must be >= 1');
    }
    if (this.speedMultiplier <= 0) {
      throw new DomainValidationError('Speed multiplier must be > 0');
    }
  }

  tick(): void {
    this.lastTickAt = new Date();
    this.updatedAt = new Date();
  }
}

export interface GameStateProps {
  id?: EntityId;
  hotelId: EntityId;
  currentDay?: number;
  currentTime?: Date;
  isPaused?: boolean;
  speedMultiplier?: number;
  lastTickAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export function createGameState(props: GameStateProps): GameState {
  return new GameState(
    props.id ?? crypto.randomUUID(),
    props.hotelId,
    props.currentDay ?? 1,
    props.currentTime ?? new Date(),
    props.isPaused ?? false,
    props.speedMultiplier ?? 1.0,
    props.lastTickAt ?? new Date(),
    props.createdAt ?? new Date(),
    props.updatedAt ?? new Date(),
  );
}