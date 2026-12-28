import type { EntityId } from '@shared/enums';

/** Notification of the protocol `game:event` (docs/architecture.md §6.1). */
export interface GameNotification {
  type:
    | 'reservation.created'
    | 'guest.checked-in'
    | 'guest.checked-out'
    | 'task.assigned'
    | 'random-event.triggered'
    | 'day.closed';
  [field: string]: unknown;
}

/** Pushes what happened in a game to the other devices of the same player. */
export abstract class IGameEventPublisher {
  /** `origin` is the client that caused the change: it already knows. */
  abstract saved(
    playerId: EntityId,
    update: { sessionId: EntityId; revision: number; day: number; minute: number },
    notifications: GameNotification[],
    origin: string | null,
  ): void;
}
