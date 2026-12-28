import { ConflictException, Injectable } from '@nestjs/common';
import { IFinancialTransactionRepository } from '@domain/repositories/i-financial-transaction.repository';
import { IHotelRepository } from '@domain/repositories/i-hotel.repository';
import { createFinancialTransaction } from '@domain/entities/financial-transaction.entity';

@Injectable()
export class TriggerRandomEventUseCase {
  constructor(
    private readonly transactionRepository: IFinancialTransactionRepository,
    private readonly hotelRepository: IHotelRepository,
  ) {}

  async execute(hotelId: string, date: Date) {
    const day = date.toDateString();
    const already = (await this.transactionRepository.findByHotelId(hotelId)).some(
      (t) => t.description.startsWith('Random event: ') && new Date(t.date).toDateString() === day,
    );
    if (already) throw new ConflictException('Random event already triggered today');

    const eventTypes = ['PIPE_LEAK', 'ELEVATOR_FAILURE', 'POWER_OUTAGE', 'NOISE_COMPLAINT', 'ROOM_DAMAGE'];
    const eventType = eventTypes[Math.floor(Math.random() * eventTypes.length)];
    const cost = Math.floor(Math.random() * 5000) + 500;
    const descriptions: Record<string, string> = {
      PIPE_LEAK: 'A pipe leaked in a room. Maintenance required.',
      ELEVATOR_FAILURE: 'Elevator out of service.',
      POWER_OUTAGE: 'Power outage in part of the hotel.',
      NOISE_COMPLAINT: 'Noise complaint from guests.',
      ROOM_DAMAGE: 'Room damage reported.',
    };

    const hotel = await this.hotelRepository.findById(hotelId);
    if (hotel) {
      hotel.deductBudget(cost);
      await this.hotelRepository.update(hotel);
    }

    const transaction = createFinancialTransaction({
      hotelId,
      type: 'EXPENSE',
      amount: cost,
      currency: 'EUR',
      description: `Random event: ${eventType}`,
      date,
      relatedId: null,
    });
    await this.transactionRepository.create(transaction);

    return { eventType, description: descriptions[eventType], affectedRoomId: null, cost };
  }
}