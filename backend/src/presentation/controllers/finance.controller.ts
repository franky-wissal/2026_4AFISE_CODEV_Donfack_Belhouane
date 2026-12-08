import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { CreateFinancialTransactionUseCase } from '@application/use-cases/finance/create-transaction.use-case';

@Controller('finance/transactions')
export class FinanceController {
  constructor(private readonly createTransactionUseCase: CreateFinancialTransactionUseCase) {}

  @Get()
  async findAll() {
    return { transactions: [] };
  }

  @Post()
  @UseGuards(AuthGuard)
  async create(@Body() body: any) {
    return this.createTransactionUseCase.execute({
      hotelId: body.hotelId,
      type: body.type,
      amount: body.amount,
      currency: body.currency,
      description: body.description,
      date: new Date(body.date),
      relatedId: body.relatedId ?? null,
    });
  }
}