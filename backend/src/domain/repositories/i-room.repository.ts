import type { Room } from '../entities/room.entity';
import type { EntityId } from '@shared/enums';
import type { RoomStatus } from '@shared/enums';

export abstract class IRoomRepository {
  abstract findById(id: EntityId): Promise<Room | null>;
  abstract findAll(): Promise<Room[]>;
  abstract findByHotelId(hotelId: EntityId): Promise<Room[]>;
  abstract findByHotelAndStatus(hotelId: EntityId, status: RoomStatus): Promise<Room[]>;
  abstract create(room: Room): Promise<Room>;
  abstract update(room: Room): Promise<Room>;
  abstract delete(id: EntityId): Promise<void>;
}