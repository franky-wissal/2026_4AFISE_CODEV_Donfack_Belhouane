import { Injectable } from '@nestjs/common';
import { IGuestRepository } from '@domain/repositories/i-guest.repository';

@Injectable()
export class ListGuestsUseCase {
  constructor(private readonly guestRepository: IGuestRepository) {}

  async execute() {
    return this.guestRepository.findAll();
  }
}
