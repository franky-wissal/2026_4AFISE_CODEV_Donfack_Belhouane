import { DomainValidationError } from '../errors/domain.error';
import type { EntityId } from '@shared/enums';

export class RoomType {
  constructor(
    public readonly id: EntityId,
    public hotelId: EntityId,
    public name: string,
    public basePrice: number,
    public capacity: number,
    public amenities: string[],
    public readonly createdAt: Date,
  ) {
    this.validate();
  }

  private validate(): void {
    if (this.capacity < 1) {
      throw new DomainValidationError('Capacity must be >= 1');
    }
    if (this.basePrice <= 0) {
      throw new DomainValidationError('Base price must be > 0');
    }
  }
}

export interface RoomTypeProps {
  id?: EntityId;
  hotelId: EntityId;
  name: string;
  basePrice: number;
  capacity: number;
  amenities?: string[];
  createdAt?: Date;
}

export function createRoomType(props: RoomTypeProps): RoomType {
  return new RoomType(
    props.id ?? crypto.randomUUID(),
    props.hotelId,
    props.name,
    props.basePrice,
    props.capacity,
    props.amenities ?? [],
    props.createdAt ?? new Date(),
  );
}