import { Injectable } from '@nestjs/common';
import { IComplaintRepository } from '@domain/repositories/i-complaint.repository';

@Injectable()
export class ListComplaintsUseCase {
  constructor(private readonly complaintRepository: IComplaintRepository) {}
  async execute(query: { hotelId?: string }) {
    if (query.hotelId) return this.complaintRepository.findByHotelId(query.hotelId);
    return this.complaintRepository.findAll();
  }
}
