import { Injectable } from '@nestjs/common';
import { IServiceRepository } from '@domain/repositories/i-service.repository';

@Injectable()
export class ListServicesUseCase {
  constructor(private readonly serviceRepository: IServiceRepository) {}
  async execute(query: { hotelId?: string }) {
    if (query.hotelId) return this.serviceRepository.findByHotelId(query.hotelId);
    return this.serviceRepository.findAll();
  }
}
