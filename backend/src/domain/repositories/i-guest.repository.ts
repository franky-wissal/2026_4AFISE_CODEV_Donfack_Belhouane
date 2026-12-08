import type { Guest } from '../entities/guest.entity';
import type { EntityId } from '@shared/enums';

export interface IGuestRepository {
  findById(id: EntityId): Promise<Guest | null>;
  findByEmail(email: string): Promise<Guest | null>;
  findAll(): Promise<Guest[]>;
  create(guest: Guest): Promise<Guest>;
  update(guest: Guest): Promise<Guest>;
  delete(id: EntityId): Promise<void>;
}