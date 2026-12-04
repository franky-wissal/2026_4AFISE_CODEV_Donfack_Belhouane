import { Controller, Get, Post, Body, Param, Patch, UseGuards } from '@nestjs/common';
import { CreateComplaintUseCase } from '@application/use-cases/complaint/create-complaint.use-case';
import { ResolveComplaintUseCase } from '@application/use-cases/complaint/resolve-complaint.use-case';

@Controller('complaints')
export class ComplaintController {
  constructor(
    private readonly createComplaintUseCase: CreateComplaintUseCase,
    private readonly resolveComplaintUseCase: ResolveComplaintUseCase,
  ) {}

  @Get()
  async findAll() {
    return { complaints: [] };
  }

  @Post()
  @UseGuards(AuthGuard)
  async create(@Body() body: any) {
    return this.createComplaintUseCase.execute({
      guestId: body.guestId,
      reservationId: body.reservationId ?? null,
      category: body.category,
      severity: body.severity,
      description: body.description,
    });
  }

  @Patch(':id/resolve')
  @UseGuards(AuthGuard)
  async resolve(@Param('id') id: string, @Body() body: any) {
    return this.resolveComplaintUseCase.execute({ id, resolution: body.resolution });
  }
}