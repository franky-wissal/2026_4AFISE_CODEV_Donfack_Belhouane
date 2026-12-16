import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { CreateHotelUseCase } from '@application/use-cases/hotel/create-hotel.use-case';
import { UpdateHotelUseCase } from '@application/use-cases/hotel/update-hotel.use-case';
import { ListHotelsUseCase } from '@application/use-cases/hotel/list-hotels.use-case';
import { GetHotelUseCase } from '@application/use-cases/hotel/get-hotel.use-case';

@Controller('hotels')
export class HotelController {
  constructor(
    private readonly createHotelUseCase: CreateHotelUseCase,
    private readonly updateHotelUseCase: UpdateHotelUseCase,
    private readonly listHotelsUseCase: ListHotelsUseCase,
    private readonly getHotelUseCase: GetHotelUseCase,
  ) {}

  @Get()
  async findAll() {
    return this.listHotelsUseCase.execute();
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.getHotelUseCase.execute(id);
  }

  @Post()
  async create(@Body() body: any) {
    return this.createHotelUseCase.execute({
      name: body.name,
      address: body.address,
      stars: body.stars,
      currency: body.currency,
    });
  }
}