import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';
import { requestContext } from '../utils/request-context';

/**
 * Attach a unique request id to every incoming request and echo it back in the
 * X-Request-Id header. The id is also stored in async-local storage so deeply
 * nested components (pipes) can read it for tracing. When the response finishes,
 * log method, path, final status code and duration. This runs for rejected
 * requests too, because middleware always executes before guards/pipes.
 *
 * Never logs bodies, passwords, tokens or the Authorization header.
 */
@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HttpRequest');

  use(req: Request, res: Response, next: NextFunction): void {
    const requestId = randomUUID();
    req.requestId = requestId;
    res.setHeader('X-Request-Id', requestId);

    const start = process.hrtime.bigint();

    res.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
      this.logger.log(
        `${req.method} ${req.originalUrl} ${res.statusCode} ${durationMs.toFixed(
          1,
        )}ms requestId=${requestId}`,
      );
    });

    requestContext.run({ requestId }, () => next());
  }
}
