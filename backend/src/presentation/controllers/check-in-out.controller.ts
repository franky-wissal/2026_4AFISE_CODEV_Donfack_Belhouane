import { Body, Controller, Post } from '@nestjs/common';
import { CheckInUseCase } from '@application/use-cases/reservation/check-in.use-case';
import { CheckOutUseCase } from '@application/use-cases/reservation/check-out.use-case';

@Controller('check-in')
export class CheckInController {
  constructor(private readonly checkInUseCase: CheckInUseCase) {}

  @Post()
  async checkIn(@Body() body: { reservationId: string }) {
    const result = await this.checkInUseCase.execute({ reservationId: body.reservationId });
    return {
      reservationId: result.reservationId,
      roomId: result.roomId,
      guestId: result.guestId,
      checkedInAt: result.checkedInAt.toISOString(),
    };
  }
}

@Controller('check-out')
export class CheckOutController {
  constructor(private readonly checkOutUseCase: CheckOutUseCase) {}

  @Post()
  async checkOut(@Body() body: { reservationId: string }) {
    const result = await this.checkOutUseCase.execute({ reservationId: body.reservationId });
    return {
      reservationId: result.reservationId,
      roomId: result.roomId,
      guestId: result.guestId,
      checkedOutAt: result.checkedOutAt.toISOString(),
      roomStatus: result.roomStatus,
    };
  }
}