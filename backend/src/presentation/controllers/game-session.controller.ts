import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { CreateGameSessionUseCase } from '@application/use-cases/game/create-game-session.use-case';
import { UpdateGameSessionUseCase } from '@application/use-cases/game/update-game-session.use-case';

@Controller('game-session')
export class GameSessionController {
  constructor(
    private readonly createGameSessionUseCase: CreateGameSessionUseCase,
    private readonly updateGameSessionUseCase: UpdateGameSessionUseCase,
  ) {}

  @Get()
  async findActive() {
    return { session: null };
  }

  @Post()
  @UseGuards(AuthGuard)
  async create(@Body() body: any) {
    return this.createGameSessionUseCase.execute({
      hotelId: body.hotelId,
      playerId: body.playerId,
      currentDay: body.currentDay,
      score: body.score,
    });
  }

  @Patch(':id')
  @UseGuards(AuthGuard)
  async update(@Param('id') id: string, @Body() body: any) {
    return this.updateGameSessionUseCase.execute({
      id,
      currentDay: body.currentDay,
      score: body.score,
      isActive: body.isActive,
    });
  }
}