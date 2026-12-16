import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { CreateGuestUseCase } from '@application/use-cases/guest/create-guest.use-case';
import { ListGuestsUseCase } from '@application/use-cases/guest/list-guests.use-case';
import { GetGuestUseCase } from '@application/use-cases/guest/get-guest.use-case';

@Controller('guests')
export class GuestController {
  constructor(
    private readonly createGuestUseCase: CreateGuestUseCase,
    private readonly listGuestsUseCase: ListGuestsUseCase,
    private readonly getGuestUseCase: GetGuestUseCase,
  ) {}

  @Get()
  async findAll() {
    return this.listGuestsUseCase.execute();
  }

  @Post()
  async create(@Body() body: any) {
    return this.createGuestUseCase.execute({
      name: body.name,
      email: body.email,
      phone: body.phone ?? null,
      loyaltyLevel: body.loyaltyLevel,
      vip: body.vip,
    });
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.getGuestUseCase.execute(id);
  }
}