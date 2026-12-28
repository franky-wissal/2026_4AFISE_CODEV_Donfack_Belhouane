import type { PlayerDto } from '@shared/dtos';

export abstract class IPasswordHasher {
  abstract hash(password: string): Promise<string>;
  abstract verify(password: string, hash: string): Promise<boolean>;
}

export abstract class ITokenService {
  abstract sign(player: PlayerDto): string;
  /** The player of a valid token, or null. */
  abstract verify(token: string): PlayerDto | null;
}
