import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { CreateServiceUseCase } from '@application/use-cases/service/create-service.use-case';

@Controller('services')
export class ServiceController {
  constructor(private readonly createServiceUseCase: CreateServiceUseCase) {}

  @Get()
  async findAll() {
    return { services: [] };
  }

  @Post()
  @UseGuards(AuthGuard)
  async create(@Body() body: any) {
    return this.createServiceUseCase.execute({
      hotelId: body.hotelId,
      name: body.name,
      category: body.category,
      price: body.price,
      isActive: body.isActive ?? true,
    });
  }
}