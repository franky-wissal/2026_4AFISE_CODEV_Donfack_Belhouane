import type { Room } from '../entities/room.entity';
import type { EntityId } from '@shared/enums';
import type { RoomStatus } from '@shared/enums';

export interface IRoomRepository {
  findById(id: EntityId): Promise<Room | null>;
  findByHotelId(hotelId: EntityId): Promise<Room[]>;
  findByHotelAndStatus(hotelId: EntityId, status: RoomStatus): Promise<Room[]>;
  create(room: Room): Promise<Room>;
  update(room: Room): Promise<Room>;
  delete(id: EntityId): Promise<void>;
}