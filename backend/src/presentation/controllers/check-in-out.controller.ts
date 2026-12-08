import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { CheckInUseCase } from '@application/use-cases/reservation/check-in.use-case';
import { CheckOutUseCase } from '@application/use-cases/reservation/check-out.use-case';

@Controller('check-in')
export class CheckInOutController {
  constructor(
    private readonly checkInUseCase: CheckInUseCase,
    private readonly checkOutUseCase: CheckOutUseCase,
  ) {}

  @Post()
  @UseGuards(AuthGuard)
  async checkIn(@Body() body: any) {
    return this.checkInUseCase.execute({ reservationId: body.reservationId });
  }
}

@Controller('check-out')
export class CheckOutController {
  constructor(private readonly checkOutUseCase: CheckOutUseCase) {}

  @Post()
  @UseGuards(AuthGuard)
  async checkOut(@Body() body: any) {
    return this.checkOutUseCase.execute({ reservationId: body.reservationId });
  }
}