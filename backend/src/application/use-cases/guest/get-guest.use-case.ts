import { Injectable, NotFoundException } from '@nestjs/common';
import { IGuestRepository } from '@domain/repositories/i-guest.repository';

@Injectable()
export class GetGuestUseCase {
  constructor(private readonly guestRepository: IGuestRepository) {}

  async execute(id: string) {
    const guest = await this.guestRepository.findById(id);
    if (!guest) throw new NotFoundException(`Guest ${id} not found`);
    return guest;
  }
}
