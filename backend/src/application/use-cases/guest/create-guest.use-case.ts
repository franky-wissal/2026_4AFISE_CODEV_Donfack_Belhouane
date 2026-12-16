import { ConflictException, Injectable } from '@nestjs/common';
import { IGuestRepository } from '@domain/repositories/i-guest.repository';
import { createGuest } from '@domain/entities/guest.entity';
import type { LoyaltyLevel } from '@shared/enums';

export interface CreateGuestRequest {
  name: string;
  email: string;
  phone?: string | null;
  loyaltyLevel?: LoyaltyLevel;
  vip?: boolean;
}

@Injectable()
export class CreateGuestUseCase {
  constructor(private readonly guestRepository: IGuestRepository) {}

  async execute(request: CreateGuestRequest) {
    const existing = await this.guestRepository.findByEmail(request.email);
    if (existing) throw new ConflictException('Guest email already exists');

    const guest = createGuest({
      name: request.name,
      email: request.email,
      phone: request.phone ?? null,
      loyaltyLevel: request.loyaltyLevel,
      vip: request.vip,
    });
    return this.guestRepository.create(guest);
  }
}
