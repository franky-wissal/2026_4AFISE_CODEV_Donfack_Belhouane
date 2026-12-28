import { Injectable, ConflictException } from '@nestjs/common';
import { IHotelDayRepository } from '@domain/repositories/i-hotel-day.repository';
import { IFinancialTransactionRepository } from '@domain/repositories/i-financial-transaction.repository';
import { IRoomRepository } from '@domain/repositories/i-room.repository';
import { IReservationRepository } from '@domain/repositories/i-reservation.repository';
import { createHotelDay } from '@domain/entities/hotel-day.entity';

export interface DailyCloseRequest {
  hotelId: string;
  date: Date;
}

@Injectable()
export class DailyCloseUseCase {
  constructor(
    private readonly hotelDayRepository: IHotelDayRepository,
    private readonly transactionRepository: IFinancialTransactionRepository,
    private readonly roomRepository: IRoomRepository,
    private readonly reservationRepository: IReservationRepository,
  ) {}

  async execute(request: DailyCloseRequest) {
    const existing = await this.hotelDayRepository.findByHotelAndDate(request.hotelId, request.date);
    if (existing) {
      throw new ConflictException('Hotel day already closed');
    }

    const transactions = await this.transactionRepository.findByHotelId(request.hotelId);
    const dayTransactions = transactions.filter(t => {
      const tDate = new Date(t.date);
      return tDate.toDateString() === request.date.toDateString();
    });

    const revenue = dayTransactions
      .filter(t => t.type === 'INCOME')
      .reduce((sum, t) => sum + t.amount, 0);
    const expense = dayTransactions
      .filter(t => t.type === 'EXPENSE')
      .reduce((sum, t) => sum + t.amount, 0);

    const rooms = await this.roomRepository.findByHotelId(request.hotelId);
    const occupied = rooms.filter((r) => r.status === 'OCCUPIED').length;
    const guestCount = (await this.reservationRepository.findByHotelId(request.hotelId))
      .filter((r) => r.status === 'CHECKED_IN')
      .reduce((sum, r) => sum + r.guestCount, 0);

    const day = createHotelDay({
      hotelId: request.hotelId,
      date: request.date,
      revenue,
      expense,
      occupancyRate: rooms.length === 0 ? 0 : Math.round((occupied / rooms.length) * 100),
      guestCount,
      events: [],
    });

    return this.hotelDayRepository.create(day);
  }
}