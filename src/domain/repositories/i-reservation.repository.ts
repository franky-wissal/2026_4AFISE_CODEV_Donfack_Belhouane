import type { Reservation } from '../entities/reservation.entity';
import type { EntityId } from '@shared/enums';
import type { ReservationStatus } from '@shared/enums';

export interface IReservationRepository {
  findById(id: EntityId): Promise<Reservation | null>;
  findByHotelId(hotelId: EntityId): Promise<Reservation[]>;
  findByRoomId(roomId: EntityId): Promise<Reservation[]>;
  findByGuestId(guestId: EntityId): Promise<Reservation[]>;
  findByStatus(status: ReservationStatus): Promise<Reservation[]>;
  create(reservation: Reservation): Promise<Reservation>;
  update(reservation: Reservation): Promise<Reservation>;
  delete(id: EntityId): Promise<void>;
}