import { Injectable } from '@nestjs/common';
import type { Construction } from '@domain/entities/construction';
import { IConstructionRepository } from '@domain/repositories/i-construction.repository';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ConstructionRepositoryImpl implements IConstructionRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByHotelId(hotelId: string): Promise<Construction[]> {
    const rows = await this.prisma.construction.findMany({
      where: { hotelId },
      orderBy: { createdAt: 'asc' },
    });
    return rows as Construction[];
  }
}
