/**
 * WebSocket exception filter.
 *
 * In a WebSocket handler, NestJS's default filter (BaseWsExceptionFilter) only
 * understands WsException; any other error, including our NotFoundException
 * from MessagingService, becomes a generic "Internal server error". This filter
 * converts HttpExceptions into WsExceptions first, so the client receives an
 * "exception" event with a useful message and status.
 */
import { ArgumentsHost, Catch, HttpException } from '@nestjs/common';
import { BaseWsExceptionFilter, WsException } from '@nestjs/websockets';

@Catch()
export class WsHttpExceptionsFilter extends BaseWsExceptionFilter {
  override catch(exception: unknown, host: ArgumentsHost): void {
    if (exception instanceof HttpException) {
      const response = exception.getResponse();
      const message =
        typeof response === 'object' && response !== null && 'message' in response
          ? (response as { message: unknown }).message
          : exception.message;
      return super.catch(new WsException({ status: exception.getStatus(), message }), host);
    }
    return super.catch(exception, host);
  }
}
