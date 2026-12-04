import { ExceptionFilter, Catch, ArgumentsHost, Logger } from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status = exception instanceof Error && 'status' in exception ? (exception as any).status : 500;
    const message = exception instanceof Error ? exception.message : 'Internal server error';

    this.logger.error(`${request.method} ${request.url} - ${status} - ${message}`);

    response.status(status).json({
      error: {
        code: status >= 500 ? 'INTERNAL_ERROR' : status === 409 ? 'CONFLICT' : status === 404 ? 'NOT_FOUND' : 'VALIDATION_ERROR',
        message,
      },
      timestamp: new Date().toISOString(),
      requestId: crypto.randomUUID(),
    });
  }
}