import { DomainValidationError } from '../errors/domain.error';
import type { EntityId } from '@shared/enums';
import type { TransactionType } from '@shared/enums';

export class FinancialTransaction {
  constructor(
    public readonly id: EntityId,
    public hotelId: EntityId,
    public type: TransactionType,
    public amount: number,
    public currency: string,
    public description: string,
    public date: Date,
    public relatedId: EntityId | null,
    public readonly createdAt: Date,
  ) {
    this.validate();
  }

  private validate(): void {
    if (this.amount <= 0) {
      throw new DomainValidationError('Transaction amount must be positive');
    }
  }
}

export interface FinancialTransactionProps {
  id?: EntityId;
  hotelId: EntityId;
  type: TransactionType;
  amount: number;
  currency?: string;
  description: string;
  date: Date;
  relatedId?: EntityId | null;
  createdAt?: Date;
}

export function createFinancialTransaction(props: FinancialTransactionProps): FinancialTransaction {
  // Checked when a transaction is recorded, not when it is read back: the calendar
  // of a game runs faster than the real one.
  if (props.date > new Date()) {
    throw new DomainValidationError('Transaction date cannot be in the future');
  }
  return new FinancialTransaction(
    props.id ?? crypto.randomUUID(),
    props.hotelId,
    props.type,
    props.amount,
    props.currency ?? 'EUR',
    props.description,
    props.date,
    props.relatedId ?? null,
    props.createdAt ?? new Date(),
  );
}