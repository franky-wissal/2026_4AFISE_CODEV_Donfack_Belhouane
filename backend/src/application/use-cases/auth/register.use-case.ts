import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import type { AuthResult, CredentialsDto } from '@shared/dtos';
import { IPasswordHasher, ITokenService } from '@application/ports/security.port';
import { createPlayer } from '@domain/entities/player.entity';
import { IPlayerRepository } from '@domain/repositories/i-player.repository';

const MIN_PASSWORD = 8;
/** bcrypt ignores everything after 72 bytes: refuse instead of truncating. */
const MAX_PASSWORD_BYTES = 72;

@Injectable()
export class RegisterUseCase {
  constructor(
    private readonly players: IPlayerRepository,
    private readonly hasher: IPasswordHasher,
    private readonly tokens: ITokenService,
  ) {}

  async execute({ username, password }: CredentialsDto): Promise<AuthResult> {
    if (password.length < MIN_PASSWORD || Buffer.byteLength(password) > MAX_PASSWORD_BYTES) {
      throw new BadRequestException(
        `Password must be ${MIN_PASSWORD} to ${MAX_PASSWORD_BYTES} bytes`,
      );
    }
    if (await this.players.findByUsername(username.toLowerCase())) {
      throw new ConflictException('Username already taken');
    }
    const player = await this.players.create(
      createPlayer({ username, passwordHash: await this.hasher.hash(password) }),
    );
    const dto = { id: player.id, username: player.username };
    return { token: this.tokens.sign(dto), player: dto };
  }
}
