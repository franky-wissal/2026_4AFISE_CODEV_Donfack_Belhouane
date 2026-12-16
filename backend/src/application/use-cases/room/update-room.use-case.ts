import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { IRoomRepository } from '@domain/repositories/i-room.repository';
import type { RoomStatus } from '@shared/enums';

export interface UpdateRoomRequest {
  id: string;
  number?: string;
  floor?: number;
  status?: RoomStatus;
  cleanliness?: number;
}

@Injectable()
export class UpdateRoomUseCase {
  constructor(private readonly roomRepository: IRoomRepository) {}

  async execute(request: UpdateRoomRequest) {
    const room = await this.roomRepository.findById(request.id);
    if (!room) throw new NotFoundException(`Room ${request.id} not found`);
    if (request.number !== undefined) room.number = request.number;
    if (request.floor !== undefined) room.floor = request.floor;
    if (request.cleanliness !== undefined) room.cleanliness = request.cleanliness;
    if (request.status !== undefined && request.status !== room.status) {
      try {
        room.transitionTo(request.status);
      } catch (error) {
        if (error instanceof Error && error.message.includes('Invalid room status transition')) {
          throw new ConflictException(error.message);
        }
        throw error;
      }
    }
    return this.roomRepository.update(room);
  }
}
