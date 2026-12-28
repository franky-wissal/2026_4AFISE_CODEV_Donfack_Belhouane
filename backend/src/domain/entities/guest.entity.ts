import { DomainValidationError } from '../errors/domain.error';
import type { EntityId } from '@shared/enums';
import type { LoyaltyLevel } from '@shared/enums';

export class Guest {
  constructor(
    public readonly id: EntityId,
    public name: string,
    public email: string,
    public phone: string | null,
    public satisfactionScore: number,
    public loyaltyLevel: LoyaltyLevel,
    public vip: boolean,
    public readonly createdAt: Date,
    public updatedAt: Date,
  ) {
    this.validate();
  }

  private validate(): void {
    if (this.satisfactionScore < 0 || this.satisfactionScore > 100) {
      throw new DomainValidationError('Satisfaction score must be between 0 and 100');
    }
  }
}

export interface GuestProps {
  id?: EntityId;
  name: string;
  email: string;
  phone?: string | null;
  satisfactionScore?: number;
  loyaltyLevel?: LoyaltyLevel;
  vip?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export function createGuest(props: GuestProps): Guest {
  return new Guest(
    props.id ?? crypto.randomUUID(),
    props.name,
    props.email,
    props.phone ?? null,
    props.satisfactionScore ?? 50,
    props.loyaltyLevel ?? 'BRONZE',
    props.vip ?? false,
    props.createdAt ?? new Date(),
    props.updatedAt ?? new Date(),
  );
}