import type { Guest } from '../entities/guest.entity';
import type { EntityId } from '@shared/enums';

export abstract class IGuestRepository {
  abstract findById(id: EntityId): Promise<Guest | null>;
  abstract findByEmail(email: string): Promise<Guest | null>;
  abstract findAll(): Promise<Guest[]>;
  abstract create(guest: Guest): Promise<Guest>;
  abstract update(guest: Guest): Promise<Guest>;
  abstract delete(id: EntityId): Promise<void>;
}