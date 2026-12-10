import { FinancialTransaction } from '@domain/entities/financial-transaction.entity';
import type { Prisma, FinancialTransaction as PrismaFinancialTransaction } from '@prisma/client';

export class FinancialTransactionMapper {
  toDomain(prisma: PrismaFinancialTransaction): FinancialTransaction {
    return new FinancialTransaction(
      prisma.id,
      prisma.hotelId,
      prisma.type as any,
      prisma.amount,
      prisma.currency,
      prisma.description,
      prisma.date,
      prisma.relatedId,
      prisma.createdAt,
    );
  }

  toPrisma(domain: FinancialTransaction): Prisma.FinancialTransactionUncheckedCreateInput {
    return {
      id: domain.id,
      hotelId: domain.hotelId,
      type: domain.type,
      amount: domain.amount,
      currency: domain.currency,
      description: domain.description,
      date: domain.date,
      relatedId: domain.relatedId,
      createdAt: domain.createdAt,
    };
  }
}