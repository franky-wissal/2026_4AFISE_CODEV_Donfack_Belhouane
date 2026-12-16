import { Injectable, NotFoundException } from '@nestjs/common';
import { IHotelRepository } from '@domain/repositories/i-hotel.repository';

@Injectable()
export class GetHotelUseCase {
  constructor(private readonly hotelRepository: IHotelRepository) {}

  async execute(id: string) {
    const hotel = await this.hotelRepository.findById(id);
    if (!hotel) throw new NotFoundException(`Hotel ${id} not found`);
    return hotel;
  }
}
