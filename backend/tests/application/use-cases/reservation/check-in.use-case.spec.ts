import { CheckInUseCase } from '@application/use-cases/reservation/check-in.use-case';
import { IReservationRepository } from '@domain/repositories/i-reservation.repository';
import { IRoomRepository } from '@domain/repositories/i-room.repository';

describe('CheckInUseCase', () => {
  it('should check in a confirmed reservation', async () => {
    const mockReservationRepository = {
      findById: jest.fn().mockResolvedValue({
        id: 'res-1',
        status: 'CONFIRMED',
        roomId: 'room-1',
        guestId: 'guest-1',
        transitionTo: jest.fn(),
      }),
      update: jest.fn().mockResolvedValue({}),
    } as unknown as IReservationRepository;

    const mockRoomRepository = {
      findById: jest.fn().mockResolvedValue({
        id: 'room-1',
        status: 'VACANT',
        transitionTo: jest.fn(),
      }),
      update: jest.fn().mockResolvedValue({}),
    } as unknown as IRoomRepository;

    const useCase = new CheckInUseCase(
      mockReservationRepository,
      mockRoomRepository,
    );

    const result = await useCase.execute({ reservationId: 'res-1' });

    expect(result.reservationId).toBe('res-1');
    expect(mockReservationRepository.update).toHaveBeenCalled();
    expect(mockRoomRepository.update).toHaveBeenCalled();
  });

  it('should reject check-in for non-confirmed reservation', async () => {
    const mockReservationRepository = {
      findById: jest.fn().mockResolvedValue({
        id: 'res-1',
        status: 'PENDING',
      }),
    } as unknown as IReservationRepository;

    const mockRoomRepository = {} as unknown as IRoomRepository;

    const useCase = new CheckInUseCase(
      mockReservationRepository,
      mockRoomRepository,
    );

    await expect(
      useCase.execute({ reservationId: 'res-1' }),
    ).rejects.toThrow('Only confirmed reservations can be checked in');
  });
});