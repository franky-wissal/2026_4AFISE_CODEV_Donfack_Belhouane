import type { EntityId } from '@shared/enums';
import type { GameClientData } from '@shared/dtos';
import type { SimState } from '@shared/sim/types';
import type { HotelProjection } from '../entities/hotel-projection';

/** A game stored on the server: the session and the full state of the engine. */
export interface GameSave {
  sessionId: EntityId;
  hotelId: EntityId;
  playerId: EntityId;
  startDate: Date;
  revision: number;
  checksum: string;
  lastBatchId: EntityId | null;
  state: SimState;
  client: GameClientData | null;
  savedAt: Date;
}

/** Element of a hotel referenced by a request, to find which hotel it belongs to. */
export type HotelResource =
  'hotel' | 'room' | 'reservation' | 'employee' | 'task' | 'complaint' | 'session';

export abstract class IGameSaveRepository {
  abstract findActiveByPlayer(playerId: EntityId): Promise<GameSave | null>;
  abstract findBySession(sessionId: EntityId): Promise<GameSave | null>;
  abstract findByHotel(hotelId: EntityId): Promise<GameSave | null>;
  /** Stores a new game; the previous active games of the player are closed. */
  abstract create(save: GameSave, projection: HotelProjection): Promise<GameSave>;
  /**
   * Stores the next revision and its projection in one transaction. Returns null
   * when `expectedRevision` is no longer the stored one (nothing is written).
   */
  abstract commit(
    save: GameSave,
    expectedRevision: number,
    projection: HotelProjection,
  ): Promise<GameSave | null>;
  /** True when the resource belongs to a hotel run by a game. */
  abstract isManaged(resource: HotelResource, id: EntityId): Promise<boolean>;
}
