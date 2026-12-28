import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { PlayerDto } from '@shared/dtos';
import { ITokenService } from '@application/ports/security.port';

const ACCESS = 'access';
/** Open to everyone, even when it writes (register, login). */
export const Public = () => SetMetadata(ACCESS, 'public');
/** Needs a player, even when it only reads (personal data). */
export const Authenticated = () => SetMetadata(ACCESS, 'authenticated');

type RequestWithPlayer = Request & { player?: PlayerDto };

export const CurrentPlayer = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<RequestWithPlayer>().player,
);

export const isRead = (method: string) => ['GET', 'HEAD', 'OPTIONS'].includes(method);

/** docs/api-contracts.md §3: every endpoint that writes needs a valid token. */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: ITokenService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithPlayer>();
    const access = this.reflector.getAllAndOverride<string | undefined>(ACCESS, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (access === 'public' || (access !== 'authenticated' && isRead(request.method))) return true;

    const [scheme, token] = (request.headers.authorization ?? '').split(' ');
    const player = scheme === 'Bearer' && token ? this.tokens.verify(token) : null;
    if (!player) throw new UnauthorizedException('Missing or invalid token');
    request.player = player;
    return true;
  }
}
