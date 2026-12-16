import { Injectable } from '@nestjs/common';
import { IRoomRepository } from '@domain/repositories/i-room.repository';
import { Room } from '@domain/entities/room.entity';
import { PrismaService } from '../prisma/prisma.service';
import { RoomMapper } from '../../mappers/room.mapper';

@Injectable()
export class RoomRepositoryImpl implements IRoomRepository {
  constructor(private readonly prisma: PrismaService, private readonly mapper: RoomMapper) {}

  async findById(id: string): Promise<Room | null> {
    const prismaRoom = await this.prisma.room.findUnique({ where: { id } });
    return prismaRoom ? this.mapper.toDomain(prismaRoom) : null;
  }

  async findAll(): Promise<Room[]> {
    const rooms = await this.prisma.room.findMany();
    return rooms.map((r) => this.mapper.toDomain(r));
  }

  async findByHotelId(hotelId: string): Promise<Room[]> {
    const rooms = await this.prisma.room.findMany({ where: { hotelId } });
    return rooms.map(r => this.mapper.toDomain(r));
  }

  async findByHotelAndStatus(hotelId: string, status: string): Promise<Room[]> {
    const rooms = await this.prisma.room.findMany({ where: { hotelId, status } });
    return rooms.map(r => this.mapper.toDomain(r));
  }

  async create(room: Room): Promise<Room> {
    const created = await this.prisma.room.create({ data: this.mapper.toPrisma(room) });
    return this.mapper.toDomain(created);
  }

  async update(room: Room): Promise<Room> {
    const updated = await this.prisma.room.update({
      where: { id: room.id },
      data: this.mapper.toPrisma(room),
    });
    return this.mapper.toDomain(updated);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.room.delete({ where: { id } });
  }
}