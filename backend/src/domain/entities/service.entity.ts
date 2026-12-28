import { DomainValidationError } from '../errors/domain.error';
import type { EntityId } from '@shared/enums';
import type { ServiceCategory } from '@shared/enums';

export class Service {
  constructor(
    public readonly id: EntityId,
    public hotelId: EntityId,
    public name: string,
    public category: ServiceCategory,
    public price: number,
    public isActive: boolean,
    public readonly createdAt: Date,
  ) {
    this.validate();
  }

  private validate(): void {
    if (this.price < 0) {
      throw new DomainValidationError('Service price must be non-negative');
    }
  }
}

export interface ServiceProps {
  id?: EntityId;
  hotelId: EntityId;
  name: string;
  category: ServiceCategory;
  price: number;
  isActive?: boolean;
  createdAt?: Date;
}

export function createService(props: ServiceProps): Service {
  return new Service(
    props.id ?? crypto.randomUUID(),
    props.hotelId,
    props.name,
    props.category,
    props.price,
    props.isActive ?? true,
    props.createdAt ?? new Date(),
  );
}