/**
 * =============================================================================
 *  EXCEPTION FILTER for microservices
 * =============================================================================
 * NestJS catches every exception thrown while handling a request and passes it
 * to an "exception filter", which decides what the caller receives.
 *
 *  - @Catch() with NO arguments = catch everything. @Catch(NotFoundException)
 *    would catch only that type.
 *  - HTTP filters implement `ExceptionFilter` and write to the HTTP response.
 *    Microservice filters implement `RpcExceptionFilter` and must return an
 *    Observable; `throwError(() => payload)` makes `payload` the error the
 *    caller's `client.send()` Observable receives.
 *  - `ArgumentsHost` describes the current execution context. Its getType() is
 *    'http', 'rpc' or 'ws', and switchToRpc() gives access to the message data
 *    and transport context.
 *
 * It is registered for every service in bootstrapMicroservice() with
 * app.useGlobalFilters(...). It could also be registered through DI with
 * `{ provide: APP_FILTER, useClass: AllRpcExceptionsFilter }` in a module,
 * which would allow it to inject other providers.
 */
import { ArgumentsHost, Catch, Logger, type RpcExceptionFilter } from '@nestjs/common';
import { Observable, throwError } from 'rxjs';
import { toRpcErrorPayload } from './rpc-error';

@Catch()
export class AllRpcExceptionsFilter implements RpcExceptionFilter<unknown> {
  private readonly logger = new Logger('RpcExceptions');

  constructor(private readonly serviceName: string) {}

  catch(exception: unknown, host: ArgumentsHost): Observable<never> {
    const payload = toRpcErrorPayload(exception, this.serviceName);
    const rpcContext = host.switchToRpc().getContext<{ getPattern?: () => string }>();
    const pattern = rpcContext?.getPattern?.() ?? 'unknown pattern';

    if (payload.statusCode >= 500) {
      this.logger.error(
        `"${pattern}" failed`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    } else {
      this.logger.warn(`"${pattern}" -> ${payload.statusCode} ${String(payload.message)}`);
    }
    return throwError(() => payload);
  }
}
