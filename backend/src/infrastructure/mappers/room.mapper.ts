import { Room } from '@domain/entities/room.entity';
import type { Prisma, Room as PrismaRoom } from '@prisma/client';

export class RoomMapper {
  toDomain(prisma: PrismaRoom): Room {
    return new Room(
      prisma.id,
      prisma.hotelId,
      prisma.roomTypeId,
      prisma.number,
      prisma.floor,
      prisma.status as any,
      prisma.cleanliness,
      prisma.lastCleanedAt,
      prisma.createdAt,
      prisma.updatedAt,
    );
  }

  toPrisma(domain: Room): Prisma.RoomUncheckedCreateInput {
    return {
      id: domain.id,
      hotelId: domain.hotelId,
      roomTypeId: domain.roomTypeId,
      number: domain.number,
      floor: domain.floor,
      status: domain.status,
      cleanliness: domain.cleanliness,
      lastCleanedAt: domain.lastCleanedAt,
      createdAt: domain.createdAt,
      updatedAt: domain.updatedAt,
    };
  }
}