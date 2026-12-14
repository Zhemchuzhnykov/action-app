/**
 * =============================================================================
 *  INTERCEPTOR: code that wraps around every handler call
 * =============================================================================
 * An interceptor runs BEFORE and AFTER a route/message handler. It receives:
 *  - ExecutionContext: what is being called (class, handler, transport type),
 *  - CallHandler: `next.handle()` invokes the handler and returns an Observable
 *    of its result.
 * Piping RxJS operators onto that Observable lets you log, time, transform or
 * cache results. Typical uses: logging, metrics, response mapping, timeouts.
 *
 * The order of the request pipeline in NestJS is:
 *   Middleware -> Guards -> Interceptors (before) -> Pipes -> HANDLER
 *   -> Interceptors (after) -> Exception filters (only if something threw)
 */
import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { Observable, finalize } from 'rxjs';
import { SharedPatterns } from '@app/contracts';

@Injectable()
export class RpcLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('Rpc');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    // The same interceptor class could run for HTTP or WebSocket handlers too,
    // so check the transport type first.
    if (context.getType() !== 'rpc') {
      return next.handle();
    }
    const rpc = context.switchToRpc();
    const pattern = rpc.getContext<{ getPattern?: () => string }>()?.getPattern?.() ?? '?';
    if (pattern === SharedPatterns.HEALTH) {
      return next.handle(); // health checks would only add noise
    }
    const data = rpc.getData<{ source?: string; occurredAt?: string } | undefined>();
    const isEvent = typeof data?.occurredAt === 'string' && typeof data?.source === 'string';
    const startedAt = Date.now();

    return next.handle().pipe(
      finalize(() => {
        const ms = Date.now() - startedAt;
        this.logger.log(
          isEvent
            ? `<- event "${pattern}" from ${data?.source} handled in ${ms} ms`
            : `<- "${pattern}" answered in ${ms} ms`,
        );
      }),
    );
  }
}
