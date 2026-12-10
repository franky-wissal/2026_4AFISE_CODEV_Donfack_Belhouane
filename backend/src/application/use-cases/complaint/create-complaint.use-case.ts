import { Injectable } from '@nestjs/common';
import { IComplaintRepository } from '@domain/repositories/i-complaint.repository';
import { createComplaint } from '@domain/entities/complaint.entity';

export interface CreateComplaintRequest {
  hotelId: string;
  guestId: string;
  reservationId?: string | null;
  category: string;
  severity: string;
  description: string;
}

@Injectable()
export class CreateComplaintUseCase {
  constructor(private readonly complaintRepository: IComplaintRepository) {}

  async execute(request: CreateComplaintRequest) {
    const complaint = createComplaint({
      hotelId: request.hotelId,
      guestId: request.guestId,
      reservationId: request.reservationId ?? null,
      category: request.category as any,
      severity: request.severity as any,
      description: request.description,
    });
    return this.complaintRepository.create(complaint);
  }
}