import { Injectable } from '@nestjs/common';
import { IFinancialTransactionRepository } from '@domain/repositories/i-financial-transaction.repository';

@Injectable()
export class ListFinancialTransactionsUseCase {
  constructor(private readonly transactionRepository: IFinancialTransactionRepository) {}

  async execute(query: { hotelId?: string }) {
    if (query.hotelId) return this.transactionRepository.findByHotelId(query.hotelId);
    return this.transactionRepository.findAll();
  }
}
