import { DomainConflictError, DomainValidationError } from '../errors/domain.error';
import type { EntityId } from '@shared/enums';
import type { RoomStatus } from '@shared/enums';

export class Room {
  constructor(
    public readonly id: EntityId,
    public hotelId: EntityId,
    public roomTypeId: EntityId,
    public number: string,
    public floor: number,
    public status: RoomStatus,
    public cleanliness: number,
    public lastCleanedAt: Date | null,
    public readonly createdAt: Date,
    public updatedAt: Date,
  ) {
    this.validate();
  }

  private validate(): void {
    if (this.cleanliness < 0 || this.cleanliness > 100) {
      throw new DomainValidationError('Cleanliness must be between 0 and 100');
    }
  }

  transitionTo(newStatus: RoomStatus): void {
    const validTransitions: Record<RoomStatus, RoomStatus[]> = {
      VACANT: ['RESERVED', 'MAINTENANCE', 'OUT_OF_ORDER'],
      RESERVED: ['OCCUPIED', 'VACANT'],
      OCCUPIED: ['DIRTY'],
      DIRTY: ['CLEANING'],
      CLEANING: ['VACANT'],
      MAINTENANCE: ['VACANT'],
      OUT_OF_ORDER: ['VACANT'],
    };

    const allowed = validTransitions[this.status] ?? [];
    if (!allowed.includes(newStatus)) {
      throw new DomainConflictError(`Invalid room status transition: ${this.status} → ${newStatus}`);
    }

    this.status = newStatus;
    this.updatedAt = new Date();

    if (newStatus === 'CLEANING') {
      this.lastCleanedAt = new Date();
    }
  }
}

export interface RoomProps {
  id?: EntityId;
  hotelId: EntityId;
  roomTypeId: EntityId;
  number: string;
  floor: number;
  status?: RoomStatus;
  cleanliness?: number;
  lastCleanedAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export function createRoom(props: RoomProps): Room {
  return new Room(
    props.id ?? crypto.randomUUID(),
    props.hotelId,
    props.roomTypeId,
    props.number,
    props.floor,
    props.status ?? 'VACANT',
    props.cleanliness ?? 100,
    props.lastCleanedAt ?? null,
    props.createdAt ?? new Date(),
    props.updatedAt ?? new Date(),
  );
}