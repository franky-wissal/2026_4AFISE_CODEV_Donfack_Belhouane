import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { CreateServiceUseCase } from '@application/use-cases/service/create-service.use-case';
import { ListServicesUseCase } from '@application/use-cases/service/list-services.use-case';

@Controller('services')
export class ServiceController {
  constructor(
    private readonly createServiceUseCase: CreateServiceUseCase,
    private readonly listServicesUseCase: ListServicesUseCase,
  ) {}

  @Get()
  async findAll(
    @Query('hotelId') hotelId?: string,
    @Query('category') category?: string,
    @Query('isActive') isActive?: string,
  ) {
    const services = await this.listServicesUseCase.execute({ hotelId });
    return services.filter((s: any) => {
      if (category && s.category !== category) return false;
      if (isActive !== undefined && s.isActive !== (isActive === 'true')) return false;
      return true;
    });
  }

  @Post()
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
