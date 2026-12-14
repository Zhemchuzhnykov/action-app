/**
 * =============================================================================
 *  MIDDLEWARE: runs before the route is even matched to a controller
 * =============================================================================
 * NestJS middleware is the same idea as Express middleware: a function (or a
 * class implementing NestMiddleware) that receives (req, res, next). It runs
 * FIRST in the request pipeline, before guards, interceptors and pipes, and
 * has no knowledge of which handler will run. Good for: request ids, logging,
 * raw header manipulation, body parsing.
 *
 * It is registered in AppModule.configure() through the MiddlewareConsumer,
 * which lets you choose the routes it applies to.
 * A class middleware can inject providers through its constructor.
 */
import { Injectable, Logger, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'node:crypto';

@Injectable()
export class RequestLoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: Request, res: Response, next: NextFunction): void {
    // A correlation id ties together all log lines of one request. Clients may
    // send their own; otherwise we create one and return it in the response.
    const requestId = (req.headers['x-request-id'] as string | undefined) ?? randomUUID();
    req.headers['x-request-id'] = requestId;
    res.setHeader('x-request-id', requestId);

    const startedAt = Date.now();
    res.on('finish', () => {
      this.logger.log(
        `${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - startedAt}ms [${requestId}]`,
      );
    });
    next();
  }
}
