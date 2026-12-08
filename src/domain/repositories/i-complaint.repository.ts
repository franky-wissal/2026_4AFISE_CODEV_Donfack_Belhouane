import type { Complaint } from '../entities/complaint.entity';
import type { EntityId } from '@shared/enums';
import type { ComplaintStatus } from '@shared/enums';

export interface IComplaintRepository {
  findById(id: EntityId): Promise<Complaint | null>;
  findByHotelId(hotelId: EntityId): Promise<Complaint[]>;
  findByGuestId(guestId: EntityId): Promise<Complaint[]>;
  findByStatus(status: ComplaintStatus): Promise<Complaint[]>;
  create(complaint: Complaint): Promise<Complaint>;
  update(complaint: Complaint): Promise<Complaint>;
  delete(id: EntityId): Promise<void>;
}