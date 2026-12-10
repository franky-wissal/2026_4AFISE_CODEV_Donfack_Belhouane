import { Service } from '@domain/entities/service.entity';
import type { Prisma, Service as PrismaService } from '@prisma/client';

export class ServiceMapper {
  toDomain(prisma: PrismaService): Service {
    return new Service(
      prisma.id,
      prisma.hotelId,
      prisma.name,
      prisma.category as any,
      prisma.price,
      prisma.isActive,
      prisma.createdAt,
    );
  }

  toPrisma(domain: Service): Prisma.ServiceUncheckedCreateInput {
    return {
      id: domain.id,
      hotelId: domain.hotelId,
      name: domain.name,
      category: domain.category,
      price: domain.price,
      isActive: domain.isActive,
      createdAt: domain.createdAt,
    };
  }
}