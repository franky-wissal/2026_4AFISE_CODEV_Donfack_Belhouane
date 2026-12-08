import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ScoringUseCase } from '@application/use-cases/game/scoring.use-case';

@Controller('scoring')
export class ScoringController {
  constructor(private readonly scoringUseCase: ScoringUseCase) {}

  @Get()
  async getScore(@Query('hotelId') hotelId: string) {
    return this.scoringUseCase.execute(hotelId);
  }
}