import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { IRoomRepository } from '@domain/repositories/i-room.repository';
import { IReservationRepository } from '@domain/repositories/i-reservation.repository';

@Injectable()
export class DeleteRoomUseCase {
  constructor(
    private readonly roomRepository: IRoomRepository,
    private readonly reservationRepository: IReservationRepository,
  ) {}

  async execute(id: string): Promise<void> {
    const room = await this.roomRepository.findById(id);
    if (!room) throw new NotFoundException(`Room ${id} not found`);

    const reservations = await this.reservationRepository.findByRoomId(id);
    const hasActive = reservations.some((r) => r.status === 'PENDING' || r.status === 'CONFIRMED' || r.status === 'CHECKED_IN');
    if (hasActive) {
      throw new ConflictException('Room has active reservations');
    }

    await this.roomRepository.delete(id);
  }
}
