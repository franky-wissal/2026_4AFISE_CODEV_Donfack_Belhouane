import { DomainValidationError } from '../errors/domain.error';
import type { EntityId } from '@shared/enums';

export const USERNAME_PATTERN = /^[A-Za-z0-9_-]{3,24}$/;

export class Player {
  constructor(
    public readonly id: EntityId,
    public readonly username: string,
    public readonly passwordHash: string,
    public readonly createdAt: Date,
  ) {}
}

export function createPlayer(props: { username: string; passwordHash: string }): Player {
  if (!USERNAME_PATTERN.test(props.username)) {
    throw new DomainValidationError('Username must be 3 to 24 letters, digits, "-" or "_"');
  }
  return new Player(
    crypto.randomUUID(),
    props.username.toLowerCase(),
    props.passwordHash,
    new Date(),
  );
}
