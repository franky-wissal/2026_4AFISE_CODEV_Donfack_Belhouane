import { Injectable } from '@nestjs/common';
import { IHotelRepository } from '@domain/repositories/i-hotel.repository';
import { Hotel } from '@domain/entities/hotel.entity';
import { PrismaService } from '../prisma/prisma.service';
import { HotelMapper } from '../../mappers/hotel.mapper';

@Injectable()
export class HotelRepositoryImpl implements IHotelRepository {
  constructor(private readonly prisma: PrismaService, private readonly mapper: HotelMapper) {}

  async findById(id: string): Promise<Hotel | null> {
    const prismaHotel = await this.prisma.hotel.findUnique({ where: { id } });
    return prismaHotel ? this.mapper.toDomain(prismaHotel) : null;
  }

  async findAll(): Promise<Hotel[]> {
    const hotels = await this.prisma.hotel.findMany();
    return hotels.map(h => this.mapper.toDomain(h));
  }

  async create(hotel: Hotel): Promise<Hotel> {
    const created = await this.prisma.hotel.create({ data: this.mapper.toPrisma(hotel) });
    return this.mapper.toDomain(created);
  }

  async update(hotel: Hotel): Promise<Hotel> {
    const updated = await this.prisma.hotel.update({
      where: { id: hotel.id },
      data: this.mapper.toPrisma(hotel),
    });
    return this.mapper.toDomain(updated);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.hotel.delete({ where: { id } });
  }
}