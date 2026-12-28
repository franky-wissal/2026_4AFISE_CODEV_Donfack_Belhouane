import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { AuthResult, CredentialsDto } from '@shared/dtos';
import { IPasswordHasher, ITokenService } from '@application/ports/security.port';
import { IPlayerRepository } from '@domain/repositories/i-player.repository';

@Injectable()
export class LoginUseCase {
  constructor(
    private readonly players: IPlayerRepository,
    private readonly hasher: IPasswordHasher,
    private readonly tokens: ITokenService,
  ) {}

  async execute({ username, password }: CredentialsDto): Promise<AuthResult> {
    const player = await this.players.findByUsername(username.toLowerCase());
    // Same answer for an unknown name and a wrong password.
    if (!player || !(await this.hasher.verify(password, player.passwordHash))) {
      throw new UnauthorizedException('Invalid username or password');
    }
    const dto = { id: player.id, username: player.username };
    return { token: this.tokens.sign(dto), player: dto };
  }
}
