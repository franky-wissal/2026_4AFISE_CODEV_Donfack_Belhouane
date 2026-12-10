import { Guest } from '@domain/entities/guest.entity';
import type { Prisma, Guest as PrismaGuest } from '@prisma/client';

export class GuestMapper {
  toDomain(prisma: PrismaGuest): Guest {
    return new Guest(
      prisma.id,
      prisma.name,
      prisma.email,
      prisma.phone,
      prisma.satisfactionScore,
      prisma.loyaltyLevel as any,
      prisma.vip,
      prisma.createdAt,
      prisma.updatedAt,
    );
  }

  toPrisma(domain: Guest): Prisma.GuestUncheckedCreateInput {
    return {
      id: domain.id,
      name: domain.name,
      email: domain.email,
      phone: domain.phone,
      satisfactionScore: domain.satisfactionScore,
      loyaltyLevel: domain.loyaltyLevel,
      vip: domain.vip,
      createdAt: domain.createdAt,
      updatedAt: domain.updatedAt,
    };
  }
}