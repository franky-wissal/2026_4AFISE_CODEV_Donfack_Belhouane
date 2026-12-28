import type { GameSaveDto } from '@shared/dtos';
import type { GameSave } from '@domain/repositories/i-game-save.repository';

export function toGameSaveDto(save: GameSave): GameSaveDto {
  return {
    sessionId: save.sessionId,
    hotelId: save.hotelId,
    revision: save.revision,
    checksum: save.checksum,
    state: save.state,
    client: save.client,
    savedAt: save.savedAt.toISOString(),
  };
}
