import { Injectable } from '@nestjs/common';
import { IGuestRepository } from '@domain/repositories/i-guest.repository';
import { Guest } from '@domain/entities/guest.entity';
import { PrismaService } from '../prisma/prisma.service';
import { GuestMapper } from '../../mappers/guest.mapper';

@Injectable()
export class GuestRepositoryImpl implements IGuestRepository {
  constructor(private readonly prisma: PrismaService, private readonly mapper: GuestMapper) {}

  async findById(id: string): Promise<Guest | null> {
    const prisma = await this.prisma.guest.findUnique({ where: { id } });
    return prisma ? this.mapper.toDomain(prisma) : null;
  }

  async findByEmail(email: string): Promise<Guest | null> {
    const prisma = await this.prisma.guest.findUnique({ where: { email } });
    return prisma ? this.mapper.toDomain(prisma) : null;
  }

  async findAll(): Promise<Guest[]> {
    const guests = await this.prisma.guest.findMany();
    return guests.map(g => this.mapper.toDomain(g));
  }

  async create(guest: Guest): Promise<Guest> {
    const created = await this.prisma.guest.create({ data: this.mapper.toPrisma(guest) });
    return this.mapper.toDomain(created);
  }

  async update(guest: Guest): Promise<Guest> {
    const updated = await this.prisma.guest.update({
      where: { id: guest.id },
      data: this.mapper.toPrisma(guest),
    });
    return this.mapper.toDomain(updated);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.guest.delete({ where: { id } });
  }
}