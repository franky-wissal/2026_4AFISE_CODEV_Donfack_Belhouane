import type { Service } from '../entities/service.entity';
import type { EntityId } from '@shared/enums';
import type { ServiceCategory } from '@shared/enums';

export abstract class IServiceRepository {
  abstract findById(id: EntityId): Promise<Service | null>;
  abstract findAll(): Promise<Service[]>;
  abstract findByHotelId(hotelId: EntityId): Promise<Service[]>;
  abstract findByCategory(category: ServiceCategory): Promise<Service[]>;
  abstract create(service: Service): Promise<Service>;
  abstract update(service: Service): Promise<Service>;
  abstract delete(id: EntityId): Promise<void>;
}