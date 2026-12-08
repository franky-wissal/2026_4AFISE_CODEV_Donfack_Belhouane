import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { IReservationRepository } from '@domain/repositories/i-reservation.repository';
import { IRoomRepository } from '@domain/repositories/i-room.repository';

export interface CheckInRequest {
  reservationId: string;
}

@Injectable()
export class CheckInUseCase {
  constructor(
    private readonly reservationRepository: IReservationRepository,
    private readonly roomRepository: IRoomRepository,
  ) {}

  async execute(request: CheckInRequest) {
    const reservation = await this.reservationRepository.findById(request.reservationId);
    if (!reservation) {
      throw new NotFoundException(`Reservation ${request.reservationId} not found`);
    }

    if (reservation.status !== 'CONFIRMED') {
      throw new ConflictException('Only confirmed reservations can be checked in');
    }

    reservation.transitionTo('CHECKED_IN');
    await this.reservationRepository.update(reservation);

    const room = await this.roomRepository.findById(reservation.roomId);
    if (room) {
      room.transitionTo('OCCUPIED');
      await this.roomRepository.update(room);
    }

    return { reservationId: reservation.id, roomId: reservation.roomId, guestId: reservation.guestId, checkedInAt: new Date() };
  }
}