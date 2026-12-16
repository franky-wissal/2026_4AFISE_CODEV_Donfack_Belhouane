import { Injectable } from '@nestjs/common';
import { IFinancialTransactionRepository } from '@domain/repositories/i-financial-transaction.repository';
import { FinancialTransaction } from '@domain/entities/financial-transaction.entity';
import { PrismaService } from '../prisma/prisma.service';
import { FinancialTransactionMapper } from '../../mappers/financial-transaction.mapper';

@Injectable()
export class FinancialTransactionRepositoryImpl implements IFinancialTransactionRepository {
  constructor(private readonly prisma: PrismaService, private readonly mapper: FinancialTransactionMapper) {}

  async findById(id: string): Promise<FinancialTransaction | null> {
    const prisma = await this.prisma.financialTransaction.findUnique({ where: { id } });
    return prisma ? this.mapper.toDomain(prisma) : null;
  }

  async findAll(): Promise<FinancialTransaction[]> {
    const transactions = await this.prisma.financialTransaction.findMany();
    return transactions.map((t) => this.mapper.toDomain(t));
  }

  async findByHotelId(hotelId: string): Promise<FinancialTransaction[]> {
    const transactions = await this.prisma.financialTransaction.findMany({ where: { hotelId } });
    return transactions.map(t => this.mapper.toDomain(t));
  }

  async findByType(type: string): Promise<FinancialTransaction[]> {
    const transactions = await this.prisma.financialTransaction.findMany({ where: { type } });
    return transactions.map(t => this.mapper.toDomain(t));
  }

  async create(transaction: FinancialTransaction): Promise<FinancialTransaction> {
    const created = await this.prisma.financialTransaction.create({ data: this.mapper.toPrisma(transaction) });
    return this.mapper.toDomain(created);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.financialTransaction.delete({ where: { id } });
  }
}