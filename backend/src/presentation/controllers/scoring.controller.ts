import { Controller, Get, Query, BadRequestException, NotFoundException } from '@nestjs/common';
import { ScoringUseCase } from '@application/use-cases/game/scoring.use-case';

@Controller('scoring')
export class ScoringController {
  constructor(private readonly scoringUseCase: ScoringUseCase) {}

  @Get()
  async getScore(@Query('hotelId') hotelId?: string) {
    if (!hotelId) throw new BadRequestException('hotelId is required');
    return this.scoringUseCase.execute(hotelId);
  }
}
