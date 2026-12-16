import { Injectable } from '@nestjs/common';
import { IHotelRepository } from '@domain/repositories/i-hotel.repository';

@Injectable()
export class ListHotelsUseCase {
  constructor(private readonly hotelRepository: IHotelRepository) {}

  async execute() {
    return this.hotelRepository.findAll();
  }
}
