import { Injectable } from '@nestjs/common';
import { IConstructionRepository } from '@domain/repositories/i-construction.repository';

@Injectable()
export class ListConstructionsUseCase {
  constructor(private readonly constructions: IConstructionRepository) {}

  async execute(hotelId: string) {
    return this.constructions.findByHotelId(hotelId);
  }
}
