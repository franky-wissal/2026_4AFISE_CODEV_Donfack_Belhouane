import type { Complaint } from '../entities/complaint.entity';
import type { EntityId } from '@shared/enums';
import type { ComplaintStatus } from '@shared/enums';

export abstract class IComplaintRepository {
  abstract findById(id: EntityId): Promise<Complaint | null>;
  abstract findAll(): Promise<Complaint[]>;
  abstract findByHotelId(hotelId: EntityId): Promise<Complaint[]>;
  abstract findByGuestId(guestId: EntityId): Promise<Complaint[]>;
  abstract findByStatus(status: ComplaintStatus): Promise<Complaint[]>;
  abstract create(complaint: Complaint): Promise<Complaint>;
  abstract update(complaint: Complaint): Promise<Complaint>;
  abstract delete(id: EntityId): Promise<void>;
}