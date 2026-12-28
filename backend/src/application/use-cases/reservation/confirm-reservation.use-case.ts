import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { IReservationRepository } from '@domain/repositories/i-reservation.repository';
import { IRoomRepository } from '@domain/repositories/i-room.repository';

/** PENDING → CONFIRMED: the room is held, the guest can check in. */
@Injectable()
export class ConfirmReservationUseCase {
  constructor(
    private readonly reservationRepository: IReservationRepository,
    private readonly roomRepository: IRoomRepository,
  ) {}

  async execute(request: { id: string }) {
    const reservation = await this.reservationRepository.findById(request.id);
    if (!reservation) throw new NotFoundException(`Reservation ${request.id} not found`);
    const room = reservation.roomId ? await this.roomRepository.findById(reservation.roomId) : null;
    if (!room) throw new ConflictException('Reservation has no room');

    reservation.transitionTo('CONFIRMED');
    if (room.status !== 'RESERVED') {
      room.transitionTo('RESERVED');
      await this.roomRepository.update(room);
    }
    return this.reservationRepository.update(reservation);
  }
}
