import { DomainConflictError, DomainValidationError } from '../errors/domain.error';
import type { EntityId } from '@shared/enums';
import type { ReservationStatus } from '@shared/enums';

export class Reservation {
  constructor(
    public readonly id: EntityId,
    public hotelId: EntityId,
    public roomId: EntityId | null,
    public guestId: EntityId,
    public checkInDate: Date,
    public checkOutDate: Date,
    public status: ReservationStatus,
    public totalAmount: number,
    public guestCount: number,
    public specialRequests: string | null,
    public readonly createdAt: Date,
    public updatedAt: Date,
  ) {
    this.validate();
  }

  private validate(): void {
    if (this.checkOutDate <= this.checkInDate) {
      throw new DomainValidationError('Check-out date must be after check-in date');
    }
    if (this.guestCount < 1) {
      throw new DomainValidationError('Guest count must be at least 1');
    }
    if (this.totalAmount < 0) {
      throw new DomainValidationError('Total amount must be non-negative');
    }
  }

  transitionTo(newStatus: ReservationStatus): void {
    const validTransitions: Record<ReservationStatus, ReservationStatus[]> = {
      PENDING: ['CONFIRMED', 'CANCELLED', 'NO_SHOW'],
      CONFIRMED: ['CHECKED_IN', 'CANCELLED', 'NO_SHOW'],
      CHECKED_IN: ['CHECKED_OUT'],
      CHECKED_OUT: [],
      CANCELLED: [],
      NO_SHOW: [],
    };

    const allowed = validTransitions[this.status] ?? [];
    if (!allowed.includes(newStatus)) {
      throw new DomainConflictError(`Invalid reservation lifecycle transition: ${this.status} → ${newStatus}`);
    }

    this.status = newStatus;
    this.updatedAt = new Date();
  }
}

export interface ReservationProps {
  id?: EntityId;
  hotelId: EntityId;
  roomId: EntityId | null;
  guestId: EntityId;
  checkInDate: Date;
  checkOutDate: Date;
  status?: ReservationStatus;
  totalAmount?: number;
  guestCount: number;
  specialRequests?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export function createReservation(props: ReservationProps): Reservation {
  return new Reservation(
    props.id ?? crypto.randomUUID(),
    props.hotelId,
    props.roomId,
    props.guestId,
    props.checkInDate,
    props.checkOutDate,
    props.status ?? 'PENDING',
    props.totalAmount ?? 0,
    props.guestCount,
    props.specialRequests ?? null,
    props.createdAt ?? new Date(),
    props.updatedAt ?? new Date(),
  );
}