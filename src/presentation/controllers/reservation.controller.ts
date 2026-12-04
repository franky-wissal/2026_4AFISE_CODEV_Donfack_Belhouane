import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { CreateReservationUseCase } from '@application/use-cases/reservation/create-reservation.use-case';
import { CancelReservationUseCase } from '@application/use-cases/reservation/cancel-reservation.use-case';

@Controller('reservations')
export class ReservationController {
  constructor(
    private readonly createReservationUseCase: CreateReservationUseCase,
    private readonly cancelReservationUseCase: CancelReservationUseCase,
  ) {}

  @Get()
  async findAll() {
    return { reservations: [] };
  }

  @Post()
  @UseGuards(AuthGuard)
  async create(@Body() body: any) {
    return this.createReservationUseCase.execute({
      roomId: body.roomId,
      guestId: body.guestId,
      checkInDate: new Date(body.checkInDate),
      checkOutDate: new Date(body.checkOutDate),
      guestCount: body.guestCount,
      specialRequests: body.specialRequests ?? null,
    });
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return { id, status: 'PENDING' };
  }

  @Post(':id/cancel')
  @UseGuards(AuthGuard)
  async cancel(@Param('id') id: string) {
    return this.cancelReservationUseCase.execute({ id });
  }
}