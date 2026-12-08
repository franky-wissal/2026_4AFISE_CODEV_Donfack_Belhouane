import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { TriggerRandomEventUseCase } from '@application/use-cases/game/trigger-random-event.use-case';

@Controller('random-events')
export class RandomEventController {
  constructor(private readonly triggerRandomEventUseCase: TriggerRandomEventUseCase) {}

  @Post()
  @UseGuards(AuthGuard)
  async trigger(@Body() body: any) {
    return this.triggerRandomEventUseCase.execute(body.hotelId, new Date(body.date));
  }
}