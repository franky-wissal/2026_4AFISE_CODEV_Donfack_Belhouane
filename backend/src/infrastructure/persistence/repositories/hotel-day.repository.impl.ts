import { Injectable } from '@nestjs/common';
import { IHotelDayRepository } from '@domain/repositories/i-hotel-day.repository';
import { HotelDay } from '@domain/entities/hotel-day.entity';
import { PrismaService } from '../prisma/prisma.service';
import { HotelDayMapper } from '../../mappers/hotel-day.mapper';

@Injectable()
export class HotelDayRepositoryImpl implements IHotelDayRepository {
  constructor(private readonly prisma: PrismaService, private readonly mapper: HotelDayMapper) {}

  async findById(id: string): Promise<HotelDay | null> {
    const prisma = await this.prisma.hotelDay.findUnique({ where: { id } });
    return prisma ? this.mapper.toDomain(prisma) : null;
  }

  async findByHotelAndDate(hotelId: string, date: Date): Promise<HotelDay | null> {
    const prisma = await this.prisma.hotelDay.findFirst({ where: { hotelId, date } });
    return prisma ? this.mapper.toDomain(prisma) : null;
  }

  async findByHotelId(hotelId: string): Promise<HotelDay[]> {
    const days = await this.prisma.hotelDay.findMany({ where: { hotelId } });
    return days.map(d => this.mapper.toDomain(d));
  }

  async create(day: HotelDay): Promise<HotelDay> {
    const created = await this.prisma.hotelDay.create({ data: this.mapper.toPrisma(day) });
    return this.mapper.toDomain(created);
  }

  async update(day: HotelDay): Promise<HotelDay> {
    const updated = await this.prisma.hotelDay.update({
      where: { id: day.id },
      data: this.mapper.toPrisma(day),
    });
    return this.mapper.toDomain(updated);
  }
}