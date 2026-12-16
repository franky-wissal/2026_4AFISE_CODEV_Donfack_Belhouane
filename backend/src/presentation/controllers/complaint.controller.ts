import { Body, Controller, Get, Param, Patch, Post, Query, BadRequestException } from '@nestjs/common';
import { CreateComplaintUseCase } from '@application/use-cases/complaint/create-complaint.use-case';
import { ResolveComplaintUseCase } from '@application/use-cases/complaint/resolve-complaint.use-case';
import { ListComplaintsUseCase } from '@application/use-cases/complaint/list-complaints.use-case';
import { IReservationRepository } from '@domain/repositories/i-reservation.repository';

@Controller('complaints')
export class ComplaintController {
  constructor(
    private readonly createComplaintUseCase: CreateComplaintUseCase,
    private readonly resolveComplaintUseCase: ResolveComplaintUseCase,
    private readonly listComplaintsUseCase: ListComplaintsUseCase,
    private readonly reservationRepository: IReservationRepository,
  ) {}

  @Get()
  async findAll(
    @Query('hotelId') hotelId?: string,
    @Query('guestId') guestId?: string,
    @Query('status') status?: string,
    @Query('severity') severity?: string,
  ) {
    const items = await this.listComplaintsUseCase.execute({ hotelId });
    return items.filter((c: any) => {
      if (guestId && c.guestId !== guestId) return false;
      if (status && c.status !== status) return false;
      if (severity && c.severity !== severity) return false;
      return true;
    });
  }

  @Post()
  async create(@Body() body: any) {
    let hotelId = body.hotelId as string | undefined;
    if (!hotelId && body.reservationId) {
      const reservation = await this.reservationRepository.findById(body.reservationId);
      hotelId = reservation?.hotelId;
    }
    if (!hotelId) throw new BadRequestException('hotelId is required (or reservationId must belong to a hotel)');

    return this.createComplaintUseCase.execute({
      hotelId,
      guestId: body.guestId,
      reservationId: body.reservationId ?? null,
      category: body.category,
      severity: body.severity,
      description: body.description,
    });
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() body: any) {
    if (body.status === 'RESOLVED' || body.resolution !== undefined) {
      return this.resolveComplaintUseCase.execute({ id, resolution: body.resolution ?? 'Resolved' });
    }
    throw new BadRequestException('Only complaint resolution is supported for now (status=RESOLVED and/or resolution)');
  }
}
