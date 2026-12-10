import { CreateComplaintUseCase } from '@application/use-cases/complaint/create-complaint.use-case';
import { IComplaintRepository } from '@domain/repositories/i-complaint.repository';

describe('CreateComplaintUseCase', () => {
  it('should create a complaint', async () => {
    const mockRepository = {
      create: jest.fn().mockResolvedValue({
        id: 'complaint-1',
        status: 'OPEN',
      }),
    } as unknown as IComplaintRepository;

    const useCase = new CreateComplaintUseCase(mockRepository);

    const result = await useCase.execute({
      hotelId: 'hotel-1',
      guestId: 'guest-1',
      reservationId: 'res-1',
      category: 'ROOM_CLEANLINESS',
      severity: 'MEDIUM',
      description: 'Room was not cleaned',
    });

    expect(result).toBeDefined();
    expect(mockRepository.create).toHaveBeenCalledTimes(1);
  });
});