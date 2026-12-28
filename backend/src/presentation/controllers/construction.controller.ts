import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { ListConstructionsUseCase } from '@application/use-cases/construction/list-constructions.use-case';

@Controller('constructions')
export class ConstructionController {
  constructor(private readonly listConstructionsUseCase: ListConstructionsUseCase) {}

  @Get()
  async findAll(@Query('hotelId') hotelId?: string) {
    if (!hotelId) throw new BadRequestException('hotelId is required');
    return this.listConstructionsUseCase.execute(hotelId);
  }
}
