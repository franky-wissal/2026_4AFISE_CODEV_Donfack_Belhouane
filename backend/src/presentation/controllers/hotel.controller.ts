import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { CreateHotelUseCase } from '@application/use-cases/hotel/create-hotel.use-case';
import { UpdateHotelUseCase } from '@application/use-cases/hotel/update-hotel.use-case';
import { AuthGuard } from '../middleware/auth.middleware';

@Controller('hotels')
export class HotelController {
  constructor(
    private readonly createHotelUseCase: CreateHotelUseCase,
    private readonly updateHotelUseCase: UpdateHotelUseCase,
  ) {}

  @Get()
  async findAll() {
    // Placeholder: would use a query use case
    return { hotels: [] };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return { id, name: 'Hotel Placeholder' };
  }

  @Post()
  @UseGuards(AuthGuard)
  async create(@Body() body: any) {
    return this.createHotelUseCase.execute({
      name: body.name,
      address: body.address,
      stars: body.stars,
      currency: body.currency,
    });
  }
}