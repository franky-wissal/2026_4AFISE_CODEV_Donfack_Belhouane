import { DomainValidationError } from '../errors/domain.error';
import type { EntityId } from '@shared/enums';

export class GameSession {
  constructor(
    public readonly id: EntityId,
    public hotelId: EntityId,
    public playerId: EntityId,
    public startDate: Date,
    public currentDay: number,
    public score: number,
    public isActive: boolean,
    public readonly createdAt: Date,
    public updatedAt: Date,
  ) {
    this.validate();
  }

  private validate(): void {
    if (this.currentDay < 1) {
      throw new DomainValidationError('Current day must be >= 1');
    }
    if (this.score < 0) {
      throw new DomainValidationError('Score must be >= 0');
    }
  }
}

export interface GameSessionProps {
  id?: EntityId;
  hotelId: EntityId;
  playerId: EntityId;
  currentDay?: number;
  score?: number;
  isActive?: boolean;
  startDate?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export function createGameSession(props: GameSessionProps): GameSession {
  return new GameSession(
    props.id ?? crypto.randomUUID(),
    props.hotelId,
    props.playerId,
    props.startDate ?? new Date(),
    props.currentDay ?? 1,
    props.score ?? 0,
    props.isActive ?? true,
    props.createdAt ?? new Date(),
    props.updatedAt ?? new Date(),
  );
}