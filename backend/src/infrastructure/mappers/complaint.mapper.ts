import { Complaint } from '@domain/entities/complaint.entity';
import type { Prisma, Complaint as PrismaComplaint } from '@prisma/client';

export class ComplaintMapper {
  toDomain(prisma: PrismaComplaint): Complaint {
    return new Complaint(
      prisma.id,
      prisma.hotelId,
      prisma.reservationId,
      prisma.guestId,
      prisma.category as any,
      prisma.severity as any,
      prisma.status as any,
      prisma.description,
      prisma.resolution,
      prisma.createdAt,
      prisma.resolvedAt,
    );
  }

  toPrisma(domain: Complaint): Prisma.ComplaintUncheckedCreateInput {
    return {
      id: domain.id,
      hotelId: domain.hotelId,
      reservationId: domain.reservationId,
      guestId: domain.guestId,
      category: domain.category,
      severity: domain.severity,
      status: domain.status,
      description: domain.description,
      resolution: domain.resolution,
      createdAt: domain.createdAt,
      resolvedAt: domain.resolvedAt,
    };
  }
}