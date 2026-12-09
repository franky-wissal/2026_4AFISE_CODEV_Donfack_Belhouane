import { FinancialTransaction } from '@domain/entities/financial-transaction.entity';
import { createFinancialTransaction } from '@domain/entities/financial-transaction.entity';

describe('FinancialTransaction Entity', () => {
  it('should create a valid transaction', () => {
    const transaction = createFinancialTransaction({
      hotelId: 'hotel-1',
      type: 'INCOME',
      amount: 15000,
      currency: 'EUR',
      description: 'Room 101 – 2 nights',
      date: new Date('2026-12-05T11:00:00Z'),
    });

    expect(transaction.type).toBe('INCOME');
    expect(transaction.amount).toBe(15000);
    expect(transaction.currency).toBe('EUR');
  });

  it('should reject non-positive amount', () => {
    expect(() =>
      createFinancialTransaction({
        hotelId: 'hotel-1',
        type: 'EXPENSE',
        amount: 0,
        currency: 'EUR',
        description: 'Test',
        date: new Date(),
      }),
    ).toThrow('Transaction amount must be positive');
  });

  it('should reject future date', () => {
    expect(() =>
      createFinancialTransaction({
        hotelId: 'hotel-1',
        type: 'EXPENSE',
        amount: 1000,
        currency: 'EUR',
        description: 'Test',
        date: new Date('2099-12-31'),
      }),
    ).toThrow('Transaction date cannot be in the future');
  });
});