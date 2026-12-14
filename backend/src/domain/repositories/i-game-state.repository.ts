import type { GameState } from '../entities/game-state.entity';
import type { EntityId } from '@shared/enums';

export abstract class IGameStateRepository {
  abstract findById(id: EntityId): Promise<GameState | null>;
  abstract findByHotelId(hotelId: EntityId): Promise<GameState | null>;
  abstract create(state: GameState): Promise<GameState>;
  abstract update(state: GameState): Promise<GameState>;
}