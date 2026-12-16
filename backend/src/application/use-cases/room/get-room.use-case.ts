import { Injectable, NotFoundException } from '@nestjs/common';
import { IRoomRepository } from '@domain/repositories/i-room.repository';

@Injectable()
export class GetRoomUseCase {
  constructor(private readonly roomRepository: IRoomRepository) {}

  async execute(id: string) {
    const room = await this.roomRepository.findById(id);
    if (!room) throw new NotFoundException(`Room ${id} not found`);
    return room;
  }
}
