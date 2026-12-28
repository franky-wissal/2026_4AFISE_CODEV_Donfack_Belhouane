import type { Player } from '../entities/player.entity';
import type { EntityId } from '@shared/enums';

export abstract class IPlayerRepository {
  abstract findById(id: EntityId): Promise<Player | null>;
  abstract findByUsername(username: string): Promise<Player | null>;
  abstract create(player: Player): Promise<Player>;
}
