import { Injectable } from '@nestjs/common';
import { IComplaintRepository } from '@domain/repositories/i-complaint.repository';
import { Complaint } from '@domain/entities/complaint.entity';
import { PrismaService } from '../prisma/prisma.service';
import { ComplaintMapper } from '../../mappers/complaint.mapper';

@Injectable()
export class ComplaintRepositoryImpl implements IComplaintRepository {
  constructor(private readonly prisma: PrismaService, private readonly mapper: ComplaintMapper) {}

  async findById(id: string): Promise<Complaint | null> {
    const prisma = await this.prisma.complaint.findUnique({ where: { id } });
    return prisma ? this.mapper.toDomain(prisma) : null;
  }

  async findAll(): Promise<Complaint[]> {
    const complaints = await this.prisma.complaint.findMany();
    return complaints.map((c) => this.mapper.toDomain(c));
  }

  async findByHotelId(hotelId: string): Promise<Complaint[]> {
    const complaints = await this.prisma.complaint.findMany({ where: { hotelId } });
    return complaints.map(c => this.mapper.toDomain(c));
  }

  async findByGuestId(guestId: string): Promise<Complaint[]> {
    const complaints = await this.prisma.complaint.findMany({ where: { guestId } });
    return complaints.map(c => this.mapper.toDomain(c));
  }

  async findByStatus(status: string): Promise<Complaint[]> {
    const complaints = await this.prisma.complaint.findMany({ where: { status } });
    return complaints.map(c => this.mapper.toDomain(c));
  }

  async create(complaint: Complaint): Promise<Complaint> {
    const created = await this.prisma.complaint.create({ data: this.mapper.toPrisma(complaint) });
    return this.mapper.toDomain(created);
  }

  async update(complaint: Complaint): Promise<Complaint> {
    const updated = await this.prisma.complaint.update({
      where: { id: complaint.id },
      data: this.mapper.toPrisma(complaint),
    });
    return this.mapper.toDomain(updated);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.complaint.delete({ where: { id } });
  }
}