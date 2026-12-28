import { Injectable, NotFoundException } from '@nestjs/common';
import { IRoomRepository } from '@domain/repositories/i-room.repository';
import { IReservationRepository } from '@domain/repositories/i-reservation.repository';

export interface CancelReservationRequest {
  id: string;
}

@Injectable()
export class CancelReservationUseCase {
  constructor(
    private readonly reservationRepository: IReservationRepository,
    private readonly roomRepository: IRoomRepository,
  ) {}

  async execute(request: CancelReservationRequest) {
    const reservation = await this.reservationRepository.findById(request.id);
    if (!reservation) {
      throw new NotFoundException(`Reservation ${request.id} not found`);
    }

    reservation.transitionTo('CANCELLED');
    const saved = await this.reservationRepository.update(reservation);

    // The room held by this reservation can be booked again.
    const room = saved.roomId ? await this.roomRepository.findById(saved.roomId) : null;
    if (room?.status === 'RESERVED') {
      const held = (await this.reservationRepository.findByRoomId(room.id)).some(
        (r) => r.status === 'CONFIRMED',
      );
      if (!held) {
        room.transitionTo('VACANT');
        await this.roomRepository.update(room);
      }
    }
    return saved;
  }
}