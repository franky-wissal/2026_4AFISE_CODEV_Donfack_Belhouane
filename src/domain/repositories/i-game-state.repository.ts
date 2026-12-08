import type { GameState } from '../entities/game-state.entity';
import type { EntityId } from '@shared/enums';

export interface IGameStateRepository {
  findById(id: EntityId): Promise<GameState | null>;
  findByHotelId(hotelId: EntityId): Promise<GameState | null>;
  create(state: GameState): Promise<GameState>;
  update(state: GameState): Promise<GameState>;
}