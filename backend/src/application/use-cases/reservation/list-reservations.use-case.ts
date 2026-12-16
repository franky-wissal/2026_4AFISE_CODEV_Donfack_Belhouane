import { Injectable } from '@nestjs/common';
import { IReservationRepository } from '@domain/repositories/i-reservation.repository';
import type { ReservationStatus } from '@shared/enums';

export interface ListReservationsQuery {
  hotelId?: string;
  roomId?: string;
  guestId?: string;
  status?: ReservationStatus;
}

@Injectable()
export class ListReservationsUseCase {
  constructor(private readonly reservationRepository: IReservationRepository) {}

  async execute(query: ListReservationsQuery) {
    let items = [] as Awaited<ReturnType<IReservationRepository['findAll']>>;

    if (query.guestId) items = await this.reservationRepository.findByGuestId(query.guestId);
    else if (query.roomId) items = await this.reservationRepository.findByRoomId(query.roomId);
    else if (query.hotelId) items = await this.reservationRepository.findByHotelId(query.hotelId);
    else if (query.status) items = await this.reservationRepository.findByStatus(query.status);
    else items = await this.reservationRepository.findAll();

    return items.filter((r) => {
      if (query.hotelId && r.hotelId !== query.hotelId) return false;
      if (query.roomId && r.roomId !== query.roomId) return false;
      if (query.guestId && r.guestId !== query.guestId) return false;
      if (query.status && r.status !== query.status) return false;
      return true;
    });
  }
}
