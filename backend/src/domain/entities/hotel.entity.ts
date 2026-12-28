import { DomainConflictError, DomainValidationError } from '../errors/domain.error';
import type { EntityId, Money } from '@shared/enums';
import type { RoomStatus } from '@shared/enums';

export class Hotel {
  constructor(
    public readonly id: EntityId,
    public name: string,
    public address: string,
    public stars: number,
    public reputationScore: number,
    public budget: Money,
    public currency: string,
    public readonly createdAt: Date,
    public updatedAt: Date,
  ) {
    this.validate();
  }

  private validate(): void {
    if (this.stars < 1 || this.stars > 5) {
      throw new DomainValidationError('Hotel stars must be between 1 and 5');
    }
    if (this.reputationScore < 0 || this.reputationScore > 100) {
      throw new DomainValidationError('Reputation score must be between 0 and 100');
    }
    if (this.budget < 0) {
      throw new DomainValidationError('Hotel budget cannot be negative');
    }
  }

  updateReputation(delta: number): void {
    this.reputationScore = Math.min(100, Math.max(0, this.reputationScore + delta));
    this.updatedAt = new Date();
  }

  deductBudget(amount: Money): void {
    if (this.budget - amount < 0) {
      throw new DomainConflictError('Insufficient budget');
    }
    this.budget -= amount;
    this.updatedAt = new Date();
  }

  addBudget(amount: Money): void {
    this.budget += amount;
    this.updatedAt = new Date();
  }
}

export interface HotelProps {
  id?: EntityId;
  name: string;
  address: string;
  stars: number;
  reputationScore?: number;
  budget?: Money;
  currency?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export function createHotel(props: HotelProps): Hotel {
  return new Hotel(
    props.id ?? crypto.randomUUID(),
    props.name,
    props.address,
    props.stars,
    props.reputationScore ?? 50,
    props.budget ?? 0,
    props.currency ?? 'EUR',
    props.createdAt ?? new Date(),
    props.updatedAt ?? new Date(),
  );
}