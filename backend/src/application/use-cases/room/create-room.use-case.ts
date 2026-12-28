import { ConflictException, Injectable } from '@nestjs/common';
import { IRoomRepository } from '@domain/repositories/i-room.repository';
import { createRoom } from '@domain/entities/room.entity';

export interface CreateRoomRequest {
  hotelId: string;
  roomTypeId: string;
  number: string;
  floor: number;
  status?: string;
  cleanliness?: number;
}

@Injectable()
export class CreateRoomUseCase {
  constructor(private readonly roomRepository: IRoomRepository) {}

  async execute(request: CreateRoomRequest) {
    const siblings = await this.roomRepository.findByHotelId(request.hotelId);
    if (siblings.some((r) => r.number === request.number && r.floor === request.floor)) {
      throw new ConflictException(`Room ${request.number} already exists on this floor`);
    }
    const room = createRoom({
      hotelId: request.hotelId,
      roomTypeId: request.roomTypeId,
      number: request.number,
      floor: request.floor,
      status: (request.status ?? 'VACANT') as any,
      cleanliness: request.cleanliness ?? 100,
    });
    return this.roomRepository.create(room);
  }
}