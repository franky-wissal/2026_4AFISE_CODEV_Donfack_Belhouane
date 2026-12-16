import { Controller, Get, Post, Patch, Body, Param, Query, BadRequestException, NotFoundException } from '@nestjs/common';
import { CreateGameSessionUseCase } from '@application/use-cases/game/create-game-session.use-case';
import { UpdateGameSessionUseCase } from '@application/use-cases/game/update-game-session.use-case';
import { GetActiveGameSessionUseCase } from '@application/use-cases/game/get-active-game-session.use-case';

@Controller('game-session')
export class GameSessionController {
  constructor(
    private readonly createGameSessionUseCase: CreateGameSessionUseCase,
    private readonly updateGameSessionUseCase: UpdateGameSessionUseCase,
    private readonly getActiveGameSessionUseCase: GetActiveGameSessionUseCase,
  ) {}

  @Get()
  async findActive(@Query('hotelId') hotelId?: string) {
    if (!hotelId) throw new BadRequestException('hotelId is required');
    const session = await this.getActiveGameSessionUseCase.execute(hotelId);
    if (!session) throw new NotFoundException('Active game session not found');
    return session;
  }

  @Post()
  async create(@Body() body: any) {
    return this.createGameSessionUseCase.execute({
      hotelId: body.hotelId,
      playerId: body.playerId,
      currentDay: body.currentDay,
      score: body.score,
    });
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() body: any) {
    return this.updateGameSessionUseCase.execute({
      id,
      currentDay: body.currentDay,
      score: body.score,
      isActive: body.isActive,
    });
  }
}
