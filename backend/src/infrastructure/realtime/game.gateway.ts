import { WebSocketGateway, WebSocketServer, type OnGatewayConnection } from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { IGameEventPublisher, type GameNotification } from '@application/ports/game-events.port';
import { ITokenService } from '@application/ports/security.port';

/** Channels of docs/architecture.md §6.1 sent by the backend. */
const EVENT_CHANNEL = 'game:event';
const STATE_CHANNEL = 'game:state';

/**
 * Real-time link. A socket authenticates with the token of the REST API and
 * only receives the games of its own player.
 */
@WebSocketGateway({ cors: { origin: true } })
export class GameGateway implements IGameEventPublisher, OnGatewayConnection {
  @WebSocketServer()
  private readonly server!: Server;

  constructor(private readonly tokens: ITokenService) {}

  handleConnection(socket: Socket): void {
    const { token, clientId } = socket.handshake.auth as { token?: unknown; clientId?: unknown };
    const player = typeof token === 'string' ? this.tokens.verify(token) : null;
    if (!player) {
      socket.disconnect(true);
      return;
    }
    void socket.join(`player:${player.id}`);
    if (typeof clientId === 'string') void socket.join(`client:${clientId}`);
  }

  saved(
    playerId: string,
    update: { sessionId: string; revision: number; day: number; minute: number },
    notifications: GameNotification[],
    origin: string | null,
  ): void {
    const room = this.server.to(`player:${playerId}`);
    const others = origin ? room.except(`client:${origin}`) : room;
    others.emit(STATE_CHANNEL, update);
    for (const notification of notifications) others.emit(EVENT_CHANNEL, notification);
  }
}
