import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { CreateRoomUseCase } from '@application/use-cases/room/create-room.use-case';
import { ListRoomsUseCase } from '@application/use-cases/room/list-rooms.use-case';
import { GetRoomUseCase } from '@application/use-cases/room/get-room.use-case';
import { DeleteRoomUseCase } from '@application/use-cases/room/delete-room.use-case';
import { UpdateRoomUseCase } from '@application/use-cases/room/update-room.use-case';
import type { RoomStatus } from '@shared/enums';

@Controller('rooms')
export class RoomController {
  constructor(
    private readonly createRoomUseCase: CreateRoomUseCase,
    private readonly listRoomsUseCase: ListRoomsUseCase,
    private readonly getRoomUseCase: GetRoomUseCase,
    private readonly deleteRoomUseCase: DeleteRoomUseCase,
    private readonly updateRoomUseCase: UpdateRoomUseCase,
  ) {}

  @Get()
  async findAll(@Query('hotelId') hotelId?: string, @Query('status') status?: RoomStatus, @Query('roomTypeId') roomTypeId?: string) {
    const rooms = await this.listRoomsUseCase.execute({ hotelId, status });
    return roomTypeId ? rooms.filter((r: any) => r.roomTypeId === roomTypeId) : rooms;
  }

  @Post()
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
    return this.getRoomUseCase.execute(id);
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() body: any) {
    return this.updateRoomUseCase.execute({
      id,
      number: body.number,
      floor: body.floor,
      status: body.status,
      cleanliness: body.cleanliness,
    });
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id') id: string) {
    await this.deleteRoomUseCase.execute(id);
  }
}
