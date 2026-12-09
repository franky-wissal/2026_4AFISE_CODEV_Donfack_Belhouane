import { CreateFinancialTransactionUseCase } from '@application/use-cases/finance/create-transaction.use-case';
import { IFinancialTransactionRepository } from '@domain/repositories/i-financial-transaction.repository';

describe('CreateFinancialTransactionUseCase', () => {
  it('should create a financial transaction', async () => {
    const mockRepository = {
      create: jest.fn().mockResolvedValue({
        id: 'txn-1',
        type: 'INCOME',
        amount: 15000,
      }),
    } as unknown as IFinancialTransactionRepository;

    const useCase = new CreateFinancialTransactionUseCase(mockRepository);

    const result = await useCase.execute({
      hotelId: 'hotel-1',
      type: 'INCOME',
      amount: 15000,
      currency: 'EUR',
      description: 'Room 101 – 2 nights',
      date: new Date('2026-12-05T11:00:00Z'),
    });

    expect(result).toBeDefined();
    expect(mockRepository.create).toHaveBeenCalledTimes(1);
  });
});