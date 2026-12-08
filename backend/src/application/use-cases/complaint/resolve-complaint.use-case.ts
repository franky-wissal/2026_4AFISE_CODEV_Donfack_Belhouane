import { Injectable, NotFoundException } from '@nestjs/common';
import { IComplaintRepository } from '@domain/repositories/i-complaint.repository';

export interface ResolveComplaintRequest {
  id: string;
  resolution: string;
}

@Injectable()
export class ResolveComplaintUseCase {
  constructor(private readonly complaintRepository: IComplaintRepository) {}

  async execute(request: ResolveComplaintRequest) {
    const complaint = await this.complaintRepository.findById(request.id);
    if (!complaint) {
      throw new NotFoundException(`Complaint ${request.id} not found`);
    }

    complaint.resolve(request.resolution);
    return this.complaintRepository.update(complaint);
  }
}