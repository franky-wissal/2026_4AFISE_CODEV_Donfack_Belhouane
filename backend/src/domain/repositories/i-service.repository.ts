import type { Service } from '../entities/service.entity';
import type { EntityId } from '@shared/enums';
import type { ServiceCategory } from '@shared/enums';

export interface IServiceRepository {
  findById(id: EntityId): Promise<Service | null>;
  findByHotelId(hotelId: EntityId): Promise<Service[]>;
  findByCategory(category: ServiceCategory): Promise<Service[]>;
  create(service: Service): Promise<Service>;
  update(service: Service): Promise<Service>;
  delete(id: EntityId): Promise<void>;
}