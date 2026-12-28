import { DomainValidationError } from '../errors/domain.error';
import type { EntityId } from '@shared/enums';
import type { ComplaintCategory } from '@shared/enums';
import type { ComplaintSeverity } from '@shared/enums';
import type { ComplaintStatus } from '@shared/enums';

export class Complaint {
  constructor(
    public readonly id: EntityId,
    public hotelId: EntityId,
    public reservationId: EntityId | null,
    public guestId: EntityId,
    public category: ComplaintCategory,
    public severity: ComplaintSeverity,
    public status: ComplaintStatus,
    public description: string,
    public resolution: string | null,
    public readonly createdAt: Date,
    public resolvedAt: Date | null,
  ) {
    this.validate();
  }

  private validate(): void {
    if (this.status === 'RESOLVED' && !this.resolvedAt) {
      throw new DomainValidationError('ResolvedAt must be set when status is RESOLVED');
    }
  }

  resolve(resolution: string): void {
    this.status = 'RESOLVED';
    this.resolution = resolution;
    this.resolvedAt = new Date();
  }

  close(): void {
    this.status = 'CLOSED';
  }
}

export interface ComplaintProps {
  id?: EntityId;
  hotelId: EntityId;
  reservationId?: EntityId | null;
  guestId: EntityId;
  category: ComplaintCategory;
  severity: ComplaintSeverity;
  status?: ComplaintStatus;
  description: string;
  resolution?: string | null;
  createdAt?: Date;
  resolvedAt?: Date | null;
}

export function createComplaint(props: ComplaintProps): Complaint {
  return new Complaint(
    props.id ?? crypto.randomUUID(),
    props.hotelId,
    props.reservationId ?? null,
    props.guestId,
    props.category,
    props.severity,
    props.status ?? 'OPEN',
    props.description,
    props.resolution ?? null,
    props.createdAt ?? new Date(),
    props.resolvedAt ?? null,
  );
}