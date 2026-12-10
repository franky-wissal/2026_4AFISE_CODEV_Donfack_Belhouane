import { HotelDay } from '@domain/entities/hotel-day.entity';
import type { Prisma, HotelDay as PrismaHotelDay } from '@prisma/client';

export class HotelDayMapper {
  toDomain(prisma: PrismaHotelDay): HotelDay {
    return new HotelDay(
      prisma.id,
      prisma.hotelId,
      prisma.date,
      prisma.revenue,
      prisma.expense,
      prisma.occupancyRate,
      prisma.guestCount,
      prisma.events as string[],
      prisma.createdAt,
    );
  }

  toPrisma(domain: HotelDay): Prisma.HotelDayUncheckedCreateInput {
    return {
      id: domain.id,
      hotelId: domain.hotelId,
      date: domain.date,
      revenue: domain.revenue,
      expense: domain.expense,
      occupancyRate: domain.occupancyRate,
      guestCount: domain.guestCount,
      events: domain.events,
      createdAt: domain.createdAt,
    };
  }
}