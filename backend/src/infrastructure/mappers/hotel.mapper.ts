import { Hotel } from '@domain/entities/hotel.entity';
import type { Prisma, Hotel as PrismaHotel } from '@prisma/client';

export class HotelMapper {
  toDomain(prisma: PrismaHotel): Hotel {
    return new Hotel(
      prisma.id,
      prisma.name,
      prisma.address,
      prisma.stars,
      prisma.reputationScore,
      prisma.budget,
      prisma.currency,
      prisma.createdAt,
      prisma.updatedAt,
    );
  }

  toPrisma(domain: Hotel): Prisma.HotelUncheckedCreateInput {
    return {
      id: domain.id,
      name: domain.name,
      address: domain.address,
      stars: domain.stars,
      reputationScore: domain.reputationScore,
      budget: domain.budget,
      currency: domain.currency,
      createdAt: domain.createdAt,
      updatedAt: domain.updatedAt,
    };
  }
}