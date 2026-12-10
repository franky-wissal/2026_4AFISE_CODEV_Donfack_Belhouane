import type { Hotel } from '../entities/hotel.entity';
import type { EntityId } from '@shared/enums';

export abstract class IHotelRepository {
  abstract findById(id: EntityId): Promise<Hotel | null>;
  abstract findAll(): Promise<Hotel[]>;
  abstract create(hotel: Hotel): Promise<Hotel>;
  abstract update(hotel: Hotel): Promise<Hotel>;
  abstract delete(id: EntityId): Promise<void>;
}