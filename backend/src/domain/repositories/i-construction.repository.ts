import type { Construction, EntityId } from '../entities/construction';

export abstract class IConstructionRepository {
  abstract findByHotelId(hotelId: EntityId): Promise<Construction[]>;
}
