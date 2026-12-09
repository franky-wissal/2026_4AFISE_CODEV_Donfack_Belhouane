import { CreateHotelUseCase } from '@application/use-cases/hotel/create-hotel.use-case';
import { IHotelRepository } from '@domain/repositories/i-hotel.repository';

describe('CreateHotelUseCase', () => {
  it('should create a hotel through the use case', async () => {
    const mockRepository = {
      create: jest.fn().mockResolvedValue({
        id: 'hotel-1',
        name: 'Grand Hotel',
        address: '123 Main St',
        stars: 4,
        reputationScore: 50,
        budget: 0,
        currency: 'EUR',
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    } as unknown as IHotelRepository;

    const useCase = new CreateHotelUseCase(mockRepository);

    const result = await useCase.execute({
      name: 'Grand Hotel',
      address: '123 Main St',
      stars: 4,
      currency: 'EUR',
    });

    expect(result.name).toBe('Grand Hotel');
    expect(mockRepository.create).toHaveBeenCalledTimes(1);
  });
});