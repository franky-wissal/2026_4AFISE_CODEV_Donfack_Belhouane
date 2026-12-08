import type { GameSession } from '../entities/game-session.entity';
import type { EntityId } from '@shared/enums';

export interface IGameSessionRepository {
  findById(id: EntityId): Promise<GameSession | null>;
  findActiveByHotelId(hotelId: EntityId): Promise<GameSession | null>;
  findByHotelId(hotelId: EntityId): Promise<GameSession[]>;
  create(session: GameSession): Promise<GameSession>;
  update(session: GameSession): Promise<GameSession>;
}