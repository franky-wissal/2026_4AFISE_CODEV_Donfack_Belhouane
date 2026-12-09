import { CheckOutUseCase } from '@application/use-cases/reservation/check-out.use-case';
import { IReservationRepository } from '@domain/repositories/i-reservation.repository';
import { IRoomRepository } from '@domain/repositories/i-room.repository';

describe('CheckOutUseCase', () => {
  it('should check out a checked-in reservation', async () => {
    const mockReservationRepository = {
      findById: jest.fn().mockResolvedValue({
        id: 'res-1',
        status: 'CHECKED_IN',
        roomId: 'room-1',
        guestId: 'guest-1',
        transitionTo: jest.fn(),
      }),
      update: jest.fn().mockResolvedValue({}),
    } as unknown as IReservationRepository;

    const mockRoomRepository = {
      findById: jest.fn().mockResolvedValue({
        id: 'room-1',
        status: 'OCCUPIED',
        transitionTo: jest.fn(),
      }),
      update: jest.fn().mockResolvedValue({}),
    } as unknown as IRoomRepository;

    const useCase = new CheckOutUseCase(
      mockReservationRepository,
      mockRoomRepository,
    );

    const result = await useCase.execute({ reservationId: 'res-1' });

    expect(result.reservationId).toBe('res-1');
    expect(result.roomStatus).toBe('DIRTY');
  });

  it('should reject check-out for non-checked-in reservation', async () => {
    const mockReservationRepository = {
      findById: jest.fn().mockResolvedValue({
        id: 'res-1',
        status: 'CONFIRMED',
      }),
    } as unknown as IReservationRepository;

    const mockRoomRepository = {} as unknown as IRoomRepository;

    const useCase = new CheckOutUseCase(
      mockReservationRepository,
      mockRoomRepository,
    );

    await expect(
      useCase.execute({ reservationId: 'res-1' }),
    ).rejects.toThrow('Only checked-in reservations can be checked out');
  });
});