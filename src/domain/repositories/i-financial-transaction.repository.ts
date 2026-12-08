import type { FinancialTransaction } from '../entities/financial-transaction.entity';
import type { EntityId } from '@shared/enums';
import type { TransactionType } from '@shared/enums';

export interface IFinancialTransactionRepository {
  findById(id: EntityId): Promise<FinancialTransaction | null>;
  findByHotelId(hotelId: EntityId): Promise<FinancialTransaction[]>;
  findByType(type: TransactionType): Promise<FinancialTransaction[]>;
  create(transaction: FinancialTransaction): Promise<FinancialTransaction>;
  delete(id: EntityId): Promise<void>;
}