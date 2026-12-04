import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { DailyCloseUseCase } from '@application/use-cases/finance/daily-close.use-case';

@Controller('finance/daily-close')
export class DailyCloseController {
  constructor(private readonly dailyCloseUseCase: DailyCloseUseCase) {}

  @Post()
  @UseGuards(AuthGuard)
  async close(@Body() body: any) {
    return this.dailyCloseUseCase.execute({
      hotelId: body.hotelId,
      date: new Date(body.date),
    });
  }
}