import { DomainConflictError, DomainValidationError } from '../errors/domain.error';
export class Money {
  constructor(public readonly amount: number, public readonly currency: string = 'EUR') {
    if (!Number.isInteger(amount)) {
      throw new DomainValidationError('Money amount must be an integer (cents)');
    }
    if (amount < 0) {
      throw new DomainValidationError('Money amount cannot be negative');
    }
    if (!/^[A-Z]{3}$/.test(currency)) {
      throw new DomainValidationError('Currency must be a 3-letter ISO code');
    }
  }

  add(other: Money): Money {
    if (this.currency !== other.currency) {
      throw new DomainConflictError('Cannot add money with different currencies');
    }
    return new Money(this.amount + other.amount, this.currency);
  }

  subtract(other: Money): Money {
    if (this.currency !== other.currency) {
      throw new DomainConflictError('Cannot subtract money with different currencies');
    }
    const result = this.amount - other.amount;
    if (result < 0) {
      throw new DomainConflictError('Insufficient money');
    }
    return new Money(result, this.currency);
  }

  toString(): string {
    return `${(this.amount / 100).toFixed(2)} ${this.currency}`;
  }
}