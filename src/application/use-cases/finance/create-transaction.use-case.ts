import { Injectable } from '@nestjs/common';
import { IFinancialTransactionRepository } from '@domain/repositories/i-financial-transaction.repository';
import { createFinancialTransaction } from '@domain/entities/financial-transaction.entity';

export interface CreateFinancialTransactionRequest {
  hotelId: string;
  type: string;
  amount: number;
  currency: string;
  description: string;
  date: Date;
  relatedId?: string | null;
}

@Injectable()
export class CreateFinancialTransactionUseCase {
  constructor(private readonly transactionRepository: IFinancialTransactionRepository) {}

  async execute(request: CreateFinancialTransactionRequest) {
    const transaction = createFinancialTransaction({
      hotelId: request.hotelId,
      type: request.type as any,
      amount: request.amount,
      currency: request.currency,
      description: request.description,
      date: request.date,
      relatedId: request.relatedId ?? null,
    });
    return this.transactionRepository.create(transaction);
  }
}