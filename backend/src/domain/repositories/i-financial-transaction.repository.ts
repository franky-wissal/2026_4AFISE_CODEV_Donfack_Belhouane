import type { FinancialTransaction } from '../entities/financial-transaction.entity';
import type { EntityId } from '@shared/enums';
import type { TransactionType } from '@shared/enums';

export abstract class IFinancialTransactionRepository {
  abstract findById(id: EntityId): Promise<FinancialTransaction | null>;
  abstract findAll(): Promise<FinancialTransaction[]>;
  abstract findByHotelId(hotelId: EntityId): Promise<FinancialTransaction[]>;
  abstract findByType(type: TransactionType): Promise<FinancialTransaction[]>;
  abstract create(transaction: FinancialTransaction): Promise<FinancialTransaction>;
  abstract delete(id: EntityId): Promise<void>;
}