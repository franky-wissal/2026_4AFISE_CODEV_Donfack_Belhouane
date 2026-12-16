import type { Reservation } from '../entities/reservation.entity';
import type { EntityId } from '@shared/enums';
import type { ReservationStatus } from '@shared/enums';

export abstract class IReservationRepository {
  abstract findById(id: EntityId): Promise<Reservation | null>;
  abstract findAll(): Promise<Reservation[]>;
  abstract findByHotelId(hotelId: EntityId): Promise<Reservation[]>;
  abstract findByRoomId(roomId: EntityId): Promise<Reservation[]>;
  abstract findByGuestId(guestId: EntityId): Promise<Reservation[]>;
  abstract findByStatus(status: ReservationStatus): Promise<Reservation[]>;
  abstract create(reservation: Reservation): Promise<Reservation>;
  abstract update(reservation: Reservation): Promise<Reservation>;
  abstract delete(id: EntityId): Promise<void>;
}