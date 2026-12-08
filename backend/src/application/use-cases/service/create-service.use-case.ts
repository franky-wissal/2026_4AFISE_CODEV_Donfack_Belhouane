import { Injectable } from '@nestjs/common';
import { IServiceRepository } from '@domain/repositories/i-service.repository';
import { createService } from '@domain/entities/service.entity';

export interface CreateServiceRequest {
  hotelId: string;
  name: string;
  category: string;
  price: number;
  isActive?: boolean;
}

@Injectable()
export class CreateServiceUseCase {
  constructor(private readonly serviceRepository: IServiceRepository) {}

  async execute(request: CreateServiceRequest) {
    const service = createService({
      hotelId: request.hotelId,
      name: request.name,
      category: request.category as any,
      price: request.price,
      isActive: request.isActive ?? true,
    });
    return this.serviceRepository.create(service);
  }
}