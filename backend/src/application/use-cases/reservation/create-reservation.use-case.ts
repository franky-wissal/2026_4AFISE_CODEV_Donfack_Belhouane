import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { IReservationRepository } from '@domain/repositories/i-reservation.repository';
import { IRoomRepository } from '@domain/repositories/i-room.repository';
import { createReservation } from '@domain/entities/reservation.entity';

export interface CreateReservationRequest {
  roomId: string;
  guestId: string;
  checkInDate: Date;
  checkOutDate: Date;
  guestCount: number;
  specialRequests?: string | null;
}

@Injectable()
export class CreateReservationUseCase {
  constructor(
    private readonly reservationRepository: IReservationRepository,
    private readonly roomRepository: IRoomRepository,
  ) {}

  async execute(request: CreateReservationRequest) {
    const room = await this.roomRepository.findById(request.roomId);
    if (!room) {
      throw new NotFoundException(`Room ${request.roomId} not found`);
    }

    if (!['VACANT', 'RESERVED'].includes(room.status)) {
      throw new ConflictException('Room is not available for reservation');
    }

    const overlapping = (await this.reservationRepository.findByRoomId(room.id)).some(
      (r) =>
        ['PENDING', 'CONFIRMED', 'CHECKED_IN'].includes(r.status) &&
        r.checkInDate < request.checkOutDate &&
        request.checkInDate < r.checkOutDate,
    );
    if (overlapping) {
      throw new ConflictException('Room is already booked for these dates');
    }

    const reservation = createReservation({
      hotelId: room.hotelId,
      roomId: request.roomId,
      guestId: request.guestId,
      checkInDate: request.checkInDate,
      checkOutDate: request.checkOutDate,
      guestCount: request.guestCount,
      specialRequests: request.specialRequests ?? null,
    });

    return this.reservationRepository.create(reservation);
  }
}