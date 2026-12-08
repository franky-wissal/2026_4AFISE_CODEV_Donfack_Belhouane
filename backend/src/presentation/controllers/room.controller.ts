import { Controller, Get, Post, Body, Param, UseGuards, Query } from '@nestjs/common';
import { CreateRoomUseCase } from '@application/use-cases/room/create-room.use-case';

@Controller('rooms')
export class RoomController {
  constructor(private readonly createRoomUseCase: CreateRoomUseCase) {}

  @Get()
  async findAll(@Query('hotelId') hotelId?: string, @Query('status') status?: string) {
    return { rooms: [], hotelId, status };
  }

  @Post()
  @UseGuards(AuthGuard)
  async create(@Body() body: any) {
    return this.createRoomUseCase.execute({
      hotelId: body.hotelId,
      roomTypeId: body.roomTypeId,
      number: body.number,
      floor: body.floor,
      status: body.status,
      cleanliness: body.cleanliness,
    });
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return { id, number: '101' };
  }
}