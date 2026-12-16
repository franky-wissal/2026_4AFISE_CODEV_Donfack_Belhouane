import { Injectable } from '@nestjs/common';
import { IServiceRepository } from '@domain/repositories/i-service.repository';
import { Service } from '@domain/entities/service.entity';
import { PrismaService } from '../prisma/prisma.service';
import { ServiceMapper } from '../../mappers/service.mapper';

@Injectable()
export class ServiceRepositoryImpl implements IServiceRepository {
  constructor(private readonly prisma: PrismaService, private readonly mapper: ServiceMapper) {}

  async findById(id: string): Promise<Service | null> {
    const prisma = await this.prisma.service.findUnique({ where: { id } });
    return prisma ? this.mapper.toDomain(prisma) : null;
  }

  async findAll(): Promise<Service[]> {
    const services = await this.prisma.service.findMany();
    return services.map((s) => this.mapper.toDomain(s));
  }

  async findByHotelId(hotelId: string): Promise<Service[]> {
    const services = await this.prisma.service.findMany({ where: { hotelId } });
    return services.map(s => this.mapper.toDomain(s));
  }

  async findByCategory(category: string): Promise<Service[]> {
    const services = await this.prisma.service.findMany({ where: { category } });
    return services.map(s => this.mapper.toDomain(s));
  }

  async create(service: Service): Promise<Service> {
    const created = await this.prisma.service.create({ data: this.mapper.toPrisma(service) });
    return this.mapper.toDomain(created);
  }

  async update(service: Service): Promise<Service> {
    const updated = await this.prisma.service.update({
      where: { id: service.id },
      data: this.mapper.toPrisma(service),
    });
    return this.mapper.toDomain(updated);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.service.delete({ where: { id } });
  }
}