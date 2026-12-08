import { Injectable } from '@nestjs/common';
import { IHotelRepository } from '@domain/repositories/i-hotel.repository';
import { createHotel } from '@domain/entities/hotel.entity';

export interface CreateHotelRequest {
  name: string;
  address: string;
  stars: number;
  currency?: string;
}

@Injectable()
export class CreateHotelUseCase {
  constructor(private readonly hotelRepository: IHotelRepository) {}

  async execute(request: CreateHotelRequest) {
    const hotel = createHotel({
      name: request.name,
      address: request.address,
      stars: request.stars,
      currency: request.currency ?? 'EUR',
    });
    return this.hotelRepository.create(hotel);
  }
}