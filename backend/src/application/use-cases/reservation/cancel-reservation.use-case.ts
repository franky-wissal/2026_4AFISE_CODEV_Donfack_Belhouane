import { Injectable, NotFoundException } from '@nestjs/common';
import { IReservationRepository } from '@domain/repositories/i-reservation.repository';

export interface CancelReservationRequest {
  id: string;
}

@Injectable()
export class CancelReservationUseCase {
  constructor(private readonly reservationRepository: IReservationRepository) {}

  async execute(request: CancelReservationRequest) {
    const reservation = await this.reservationRepository.findById(request.id);
    if (!reservation) {
      throw new NotFoundException(`Reservation ${request.id} not found`);
    }

    reservation.transitionTo('CANCELLED');
    return this.reservationRepository.update(reservation);
  }
}