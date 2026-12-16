import { Injectable, NotFoundException } from '@nestjs/common';
import { IRoomRepository } from '@domain/repositories/i-room.repository';
import type { RoomStatus } from '@shared/enums';

export interface ListRoomsQuery {
  hotelId?: string;
  status?: RoomStatus;
}

@Injectable()
export class ListRoomsUseCase {
  constructor(private readonly roomRepository: IRoomRepository) {}

  async execute(query: ListRoomsQuery) {
    if (query.hotelId && query.status) {
      return this.roomRepository.findByHotelAndStatus(query.hotelId, query.status);
    }
    if (query.hotelId) {
      return this.roomRepository.findByHotelId(query.hotelId);
    }
    const rooms = await this.roomRepository.findAll();
    if (query.status) return rooms.filter((r) => r.status === query.status);
    return rooms;
  }
}
