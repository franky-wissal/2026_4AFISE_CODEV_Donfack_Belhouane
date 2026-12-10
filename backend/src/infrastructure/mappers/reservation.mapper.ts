import { Reservation } from '@domain/entities/reservation.entity';
import type { Prisma, Reservation as PrismaReservation } from '@prisma/client';

export class ReservationMapper {
  toDomain(prisma: PrismaReservation): Reservation {
    return new Reservation(
      prisma.id,
      prisma.hotelId,
      prisma.roomId,
      prisma.guestId,
      prisma.checkInDate,
      prisma.checkOutDate,
      prisma.status as any,
      prisma.totalAmount,
      prisma.guestCount,
      prisma.specialRequests,
      prisma.createdAt,
      prisma.updatedAt,
    );
  }

  toPrisma(domain: Reservation): Prisma.ReservationUncheckedCreateInput {
    return {
      id: domain.id,
      hotelId: domain.hotelId,
      roomId: domain.roomId,
      guestId: domain.guestId,
      checkInDate: domain.checkInDate,
      checkOutDate: domain.checkOutDate,
      status: domain.status,
      totalAmount: domain.totalAmount,
      guestCount: domain.guestCount,
      specialRequests: domain.specialRequests,
      createdAt: domain.createdAt,
      updatedAt: domain.updatedAt,
    };
  }
}