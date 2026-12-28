import { Body, Controller, Get, Param, Patch, Post, Query, BadRequestException } from '@nestjs/common';
import { CreateReservationUseCase } from '@application/use-cases/reservation/create-reservation.use-case';
import { ConfirmReservationUseCase } from '@application/use-cases/reservation/confirm-reservation.use-case';
import { CancelReservationUseCase } from '@application/use-cases/reservation/cancel-reservation.use-case';
import { ListReservationsUseCase } from '@application/use-cases/reservation/list-reservations.use-case';
import { GetReservationUseCase } from '@application/use-cases/reservation/get-reservation.use-case';
import type { ReservationStatus } from '@shared/enums';

@Controller('reservations')
export class ReservationController {
  constructor(
    private readonly createReservationUseCase: CreateReservationUseCase,
    private readonly confirmReservationUseCase: ConfirmReservationUseCase,
    private readonly cancelReservationUseCase: CancelReservationUseCase,
    private readonly listReservationsUseCase: ListReservationsUseCase,
    private readonly getReservationUseCase: GetReservationUseCase,
  ) {}

  @Get()
  async findAll(
    @Query('hotelId') hotelId?: string,
    @Query('roomId') roomId?: string,
    @Query('guestId') guestId?: string,
    @Query('status') status?: ReservationStatus,
  ) {
    return this.listReservationsUseCase.execute({ hotelId, roomId, guestId, status });
  }

  @Post()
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
    return this.getReservationUseCase.execute(id);
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() body: any) {
    if (body.status === 'CANCELLED') {
      return this.cancelReservationUseCase.execute({ id });
    }
    if (body.status === 'CONFIRMED') {
      return this.confirmReservationUseCase.execute({ id });
    }
    throw new BadRequestException('Only status=CONFIRMED or CANCELLED is supported by PATCH /reservations/:id for now');
  }
}
