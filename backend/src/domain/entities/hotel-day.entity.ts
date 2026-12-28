import { DomainValidationError } from '../errors/domain.error';
import type { EntityId } from '@shared/enums';

export class HotelDay {
  constructor(
    public readonly id: EntityId,
    public hotelId: EntityId,
    public date: Date,
    public revenue: number,
    public expense: number,
    public occupancyRate: number,
    public guestCount: number,
    public events: string[],
    public readonly createdAt: Date,
  ) {
    this.validate();
  }

  private validate(): void {
    if (this.occupancyRate < 0 || this.occupancyRate > 100) {
      throw new DomainValidationError('Occupancy rate must be between 0 and 100');
    }
    if (this.revenue < 0 || this.expense < 0) {
      throw new DomainValidationError('Revenue and expense must be non-negative');
    }
  }
}

export interface HotelDayProps {
  id?: EntityId;
  hotelId: EntityId;
  date: Date;
  revenue?: number;
  expense?: number;
  occupancyRate?: number;
  guestCount?: number;
  events?: string[];
  createdAt?: Date;
}

export function createHotelDay(props: HotelDayProps): HotelDay {
  return new HotelDay(
    props.id ?? crypto.randomUUID(),
    props.hotelId,
    props.date,
    props.revenue ?? 0,
    props.expense ?? 0,
    props.occupancyRate ?? 0,
    props.guestCount ?? 0,
    props.events ?? [],
    props.createdAt ?? new Date(),
  );
}