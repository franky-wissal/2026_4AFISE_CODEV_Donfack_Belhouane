import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { compare, hash } from 'bcryptjs';
import type { PlayerDto } from '@shared/dtos';
import { IPasswordHasher, ITokenService } from '@application/ports/security.port';

const BCRYPT_ROUNDS = 10;

@Injectable()
export class BcryptPasswordHasher implements IPasswordHasher {
  hash(password: string): Promise<string> {
    return hash(password, BCRYPT_ROUNDS);
  }

  verify(password: string, passwordHash: string): Promise<boolean> {
    return compare(password, passwordHash);
  }
}

@Injectable()
export class JwtTokenService implements ITokenService {
  constructor(private readonly jwt: JwtService) {}

  sign(player: PlayerDto): string {
    return this.jwt.sign({ sub: player.id, username: player.username });
  }

  verify(token: string): PlayerDto | null {
    try {
      const payload = this.jwt.verify<{ sub: string; username: string }>(token);
      return { id: payload.sub, username: payload.username };
    } catch {
      return null;
    }
  }
}
