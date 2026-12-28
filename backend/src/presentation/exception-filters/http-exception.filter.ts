import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import { Request, Response } from 'express';
import type { ApiError } from '@shared/dtos';
import { DomainConflictError, DomainValidationError } from '@domain/errors/domain.error';

/** Error codes of docs/api-contracts.md §2. */
const CODES: Record<number, string> = {
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
};

/** Prisma errors caused by the request, not by the server. */
const PRISMA: Record<string, { status: number; message: string }> = {
  P2002: { status: 409, message: 'This value already exists' },
  P2003: { status: 409, message: 'A referenced element does not exist' },
  P2023: { status: 400, message: 'Invalid identifier' },
  P2025: { status: 404, message: 'Element not found' },
};

function describe(exception: unknown): { status: number; message: string } {
  if (exception instanceof HttpException) {
    const body = exception.getResponse();
    const detail = typeof body === 'object' ? (body as { message?: unknown }).message : body;
    const message = Array.isArray(detail) ? detail.join('; ') : exception.message;
    return { status: exception.getStatus(), message };
  }
  if (exception instanceof DomainValidationError) return { status: 400, message: exception.message };
  if (exception instanceof DomainConflictError) return { status: 409, message: exception.message };
  const { code, status, message } = (exception ?? {}) as Record<string, unknown>;
  if (typeof code === 'string' && PRISMA[code]) return PRISMA[code];
  // Errors of Express itself (malformed JSON, body too large).
  if (typeof status === 'number' && status >= 400 && status < 500) {
    return { status, message: String(message) };
  }
  // The detail stays in the logs: it may describe the database.
  return { status: 500, message: 'Internal server error' };
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const { status, message } = describe(exception);

    if (status >= 500) {
      const detail = exception instanceof Error ? exception.stack : String(exception);
      this.logger.error(`${request.method} ${request.url} - ${status} - ${detail}`);
    } else {
      this.logger.warn(`${request.method} ${request.url} - ${status} - ${message}`);
    }

    const error: ApiError = {
      code: CODES[status] ?? (status >= 500 ? 'INTERNAL_ERROR' : 'VALIDATION_ERROR'),
      message,
    };
    response.status(status).json({
      error,
      timestamp: new Date().toISOString(),
      requestId: crypto.randomUUID(),
    });
  }
}
