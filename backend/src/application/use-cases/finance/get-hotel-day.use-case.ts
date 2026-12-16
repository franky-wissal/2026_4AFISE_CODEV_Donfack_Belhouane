import { Injectable } from '@nestjs/common';
import { IHotelDayRepository } from '@domain/repositories/i-hotel-day.repository';

@Injectable()
export class GetHotelDayUseCase {
  constructor(private readonly hotelDayRepository: IHotelDayRepository) {}

  async execute(query: { hotelId: string; date?: string }) {
    if (query.date) {
      return this.hotelDayRepository.findByHotelAndDate(query.hotelId, new Date(query.date));
    }
    const days = await this.hotelDayRepository.findByHotelId(query.hotelId);
    return days.sort((a, b) => b.date.getTime() - a.date.getTime())[0] ?? null;
  }
}
