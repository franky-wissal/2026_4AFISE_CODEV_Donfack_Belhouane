import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import type { PlayerDto } from '@shared/dtos';
import { GetCurrentGameUseCase } from '@application/use-cases/game-save/get-current-game.use-case';
import { PlayCommandsUseCase } from '@application/use-cases/game-save/play-commands.use-case';
import { StartGameUseCase } from '@application/use-cases/game-save/start-game.use-case';
import { PlayCommandsBody } from '../dto/requests.dto';
import { Authenticated, CurrentPlayer } from '../middleware/auth.middleware';

@Authenticated()
@ApiBearerAuth('JWT-auth')
@Controller('game-saves')
export class GameSaveController {
  constructor(
    private readonly startGameUseCase: StartGameUseCase,
    private readonly getCurrentGameUseCase: GetCurrentGameUseCase,
    private readonly playCommandsUseCase: PlayCommandsUseCase,
  ) {}

  @Post()
  async start(@CurrentPlayer() player: PlayerDto) {
    return this.startGameUseCase.execute(player.id);
  }

  @Get('current')
  async current(@CurrentPlayer() player: PlayerDto) {
    return this.getCurrentGameUseCase.execute(player.id);
  }

  @Post(':id/commands')
  @HttpCode(200)
  async play(
    @CurrentPlayer() player: PlayerDto,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: PlayCommandsBody,
    @Headers('x-client-id') clientId?: string,
  ) {
    return this.playCommandsUseCase.execute({
      sessionId: id,
      playerId: player.id,
      batchId: body.batchId,
      revision: body.revision,
      commands: body.commands,
      checksum: body.checksum,
      client: body.client,
      origin: clientId ?? null,
    });
  }
}
