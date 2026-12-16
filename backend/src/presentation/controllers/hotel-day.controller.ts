import { Controller, Get, Query, BadRequestException, NotFoundException } from '@nestjs/common';
import { GetHotelDayUseCase } from '@application/use-cases/finance/get-hotel-day.use-case';

@Controller('hotel-day')
export class HotelDayController {
  constructor(private readonly getHotelDayUseCase: GetHotelDayUseCase) {}

  @Get()
  async get(@Query('hotelId') hotelId?: string, @Query('date') date?: string) {
    if (!hotelId) throw new BadRequestException('hotelId is required');
    const day = await this.getHotelDayUseCase.execute({ hotelId, date });
    if (!day) throw new NotFoundException('Hotel day not found');
    return day;
  }
}
