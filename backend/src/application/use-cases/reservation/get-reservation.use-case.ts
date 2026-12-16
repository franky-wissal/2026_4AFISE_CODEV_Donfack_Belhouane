import { Injectable, NotFoundException } from '@nestjs/common';
import { IReservationRepository } from '@domain/repositories/i-reservation.repository';

@Injectable()
export class GetReservationUseCase {
  constructor(private readonly reservationRepository: IReservationRepository) {}

  async execute(id: string) {
    const reservation = await this.reservationRepository.findById(id);
    if (!reservation) throw new NotFoundException(`Reservation ${id} not found`);
    return reservation;
  }
}
