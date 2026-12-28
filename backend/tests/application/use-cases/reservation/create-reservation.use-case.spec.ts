import { CreateReservationUseCase } from '@application/use-cases/reservation/create-reservation.use-case';
import { IReservationRepository } from '@domain/repositories/i-reservation.repository';
import { IRoomRepository } from '@domain/repositories/i-room.repository';

describe('CreateReservationUseCase', () => {
  it('should create a reservation when room is available', async () => {
    const mockReservationRepository = {
      findByRoomId: jest.fn().mockResolvedValue([]),
      create: jest.fn().mockResolvedValue({
        id: 'res-1',
        status: 'PENDING',
      }),
    } as unknown as IReservationRepository;

    const mockRoomRepository = {
      findById: jest.fn().mockResolvedValue({
        id: 'room-1',
        status: 'VACANT',
      }),
    } as unknown as IRoomRepository;

    const useCase = new CreateReservationUseCase(
      mockReservationRepository,
      mockRoomRepository,
    );

    const result = await useCase.execute({
      roomId: 'room-1',
      guestId: 'guest-1',
      checkInDate: new Date('2026-12-05T15:00:00Z'),
      checkOutDate: new Date('2026-12-07T11:00:00Z'),
      guestCount: 2,
    });

    expect(result).toBeDefined();
    expect(mockReservationRepository.create).toHaveBeenCalledTimes(1);
  });

  it('should reject reservation for unavailable room', async () => {
    const mockReservationRepository = {
      create: jest.fn(),
    } as unknown as IReservationRepository;

    const mockRoomRepository = {
      findById: jest.fn().mockResolvedValue({
        id: 'room-1',
        status: 'OCCUPIED',
      }),
    } as unknown as IRoomRepository;

    const useCase = new CreateReservationUseCase(
      mockReservationRepository,
      mockRoomRepository,
    );

    await expect(
      useCase.execute({
        roomId: 'room-1',
        guestId: 'guest-1',
        checkInDate: new Date('2026-12-05T15:00:00Z'),
        checkOutDate: new Date('2026-12-07T11:00:00Z'),
        guestCount: 2,
      }),
    ).rejects.toThrow('Room is not available for reservation');
  });
});