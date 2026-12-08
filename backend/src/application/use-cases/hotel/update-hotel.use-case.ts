import { Injectable, NotFoundException } from '@nestjs/common';
import { IHotelRepository } from '@domain/repositories/i-hotel.repository';

export interface UpdateHotelRequest {
  id: string;
  name?: string;
  address?: string;
  stars?: number;
}

@Injectable()
export class UpdateHotelUseCase {
  constructor(private readonly hotelRepository: IHotelRepository) {}

  async execute(request: UpdateHotelRequest) {
    const hotel = await this.hotelRepository.findById(request.id);
    if (!hotel) {
      throw new NotFoundException(`Hotel ${request.id} not found`);
    }

    if (request.name !== undefined) hotel.name = request.name;
    if (request.address !== undefined) hotel.address = request.address;
    if (request.stars !== undefined) hotel.stars = request.stars;

    return this.hotelRepository.update(hotel);
  }
}