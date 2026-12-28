import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import type { PlayerDto } from '@shared/dtos';
import { LoginUseCase } from '@application/use-cases/auth/login.use-case';
import { RegisterUseCase } from '@application/use-cases/auth/register.use-case';
import { CredentialsBody } from '../dto/requests.dto';
import { Authenticated, CurrentPlayer, Public } from '../middleware/auth.middleware';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly registerUseCase: RegisterUseCase,
    private readonly loginUseCase: LoginUseCase,
  ) {}

  @Public()
  @Post('register')
  async register(@Body() body: CredentialsBody) {
    return this.registerUseCase.execute(body);
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  async login(@Body() body: CredentialsBody) {
    return this.loginUseCase.execute(body);
  }

  @Authenticated()
  @ApiBearerAuth('JWT-auth')
  @Get('me')
  me(@CurrentPlayer() player: PlayerDto) {
    return player;
  }
}
