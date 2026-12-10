import type { GameSession } from '../entities/game-session.entity';
import type { EntityId } from '@shared/enums';

export abstract class IGameSessionRepository {
  abstract findById(id: EntityId): Promise<GameSession | null>;
  abstract findActiveByHotelId(hotelId: EntityId): Promise<GameSession | null>;
  abstract findByHotelId(hotelId: EntityId): Promise<GameSession[]>;
  abstract create(session: GameSession): Promise<GameSession>;
  abstract update(session: GameSession): Promise<GameSession>;
}