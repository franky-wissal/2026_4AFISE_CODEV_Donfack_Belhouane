import { Body, Controller, Get, Post, Query, BadRequestException } from '@nestjs/common';
import { CreateFinancialTransactionUseCase } from '@application/use-cases/finance/create-transaction.use-case';
import { ListFinancialTransactionsUseCase } from '@application/use-cases/finance/list-transactions.use-case';
import { IReservationRepository } from '@domain/repositories/i-reservation.repository';

@Controller('finance/transactions')
export class FinanceController {
  constructor(
    private readonly createTransactionUseCase: CreateFinancialTransactionUseCase,
    private readonly listTransactionsUseCase: ListFinancialTransactionsUseCase,
    private readonly reservationRepository: IReservationRepository,
  ) {}

  @Get()
  async findAll(
    @Query('hotelId') hotelId?: string,
    @Query('type') type?: string,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
  ) {
    const items = await this.listTransactionsUseCase.execute({ hotelId });
    const from = dateFrom ? new Date(dateFrom) : null;
    const to = dateTo ? new Date(dateTo) : null;
    return items.filter((t: any) => {
      if (type && t.type !== type) return false;
      const d = new Date(t.date);
      if (from && d < from) return false;
      if (to && d > to) return false;
      return true;
    });
  }

  @Post()
  async create(@Body() body: any) {
    let hotelId = body.hotelId as string | undefined;
    if (!hotelId && body.relatedId) {
      const reservation = await this.reservationRepository.findById(body.relatedId);
      hotelId = reservation?.hotelId;
    }
    if (!hotelId) throw new BadRequestException('hotelId is required (or relatedId must reference a reservation)');

    return this.createTransactionUseCase.execute({
      hotelId,
      type: body.type,
      amount: body.amount,
      currency: body.currency ?? 'EUR',
      description: body.description,
      date: new Date(body.date),
      relatedId: body.relatedId ?? null,
    });
  }
}
