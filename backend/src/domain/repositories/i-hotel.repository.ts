import type { Hotel } from '../entities/hotel.entity';
import type { EntityId } from '@shared/enums';

export interface IHotelRepository {
  findById(id: EntityId): Promise<Hotel | null>;
  findAll(): Promise<Hotel[]>;
  create(hotel: Hotel): Promise<Hotel>;
  update(hotel: Hotel): Promise<Hotel>;
  delete(id: EntityId): Promise<void>;
}