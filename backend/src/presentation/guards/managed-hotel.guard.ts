import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import {
  IGameSaveRepository,
  type HotelResource,
} from '@domain/repositories/i-game-save.repository';
import { isRead } from '../middleware/auth.middleware';

const BY_ROUTE: Record<string, HotelResource> = {
  hotels: 'hotel',
  rooms: 'room',
  reservations: 'reservation',
  employees: 'employee',
  tasks: 'task',
  complaints: 'complaint',
  'game-session': 'session',
};

const BY_FIELD: Record<string, HotelResource> = {
  hotelId: 'hotel',
  roomId: 'room',
  reservationId: 'reservation',
  relatedId: 'reservation',
};

/**
 * The hotel of a game only changes through its commands (POST
 * /game-saves/:id/commands): a direct write would let a player cheat, or touch
 * the hotel of somebody else, and would be lost at the next save.
 */
@Injectable()
export class ManagedHotelGuard implements CanActivate {
  constructor(private readonly saves: IGameSaveRepository) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    if (isRead(request.method)) return true;
    // Express ignores the case of the path: /api/ROOMS is /api/rooms.
    const route = request.path.toLowerCase().replace(/^\/api\//, '').split('/')[0] ?? '';
    if (route === 'game-saves' || route === 'auth') return true;

    const refs: [HotelResource, unknown][] = Object.entries(BY_FIELD).map(([field, resource]) => [
      resource,
      (request.body as Record<string, unknown> | undefined)?.[field],
    ]);
    const resource = BY_ROUTE[route];
    if (resource) refs.push([resource, request.params.id ?? request.params.employeeId]);

    for (const [kind, id] of refs) {
      if (typeof id === 'string' && (await this.saves.isManaged(kind, id))) {
        throw new ForbiddenException('This hotel is run by a game: use its commands');
      }
    }
    return true;
  }
}
