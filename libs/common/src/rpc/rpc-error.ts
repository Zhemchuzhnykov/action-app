/**
 * How errors cross service boundaries.
 *
 * Inside a microservice you simply `throw new NotFoundException('...')` (the
 * same built-in HTTP exceptions you would use in a REST controller). NestJS's
 * DEFAULT microservice exception filter would turn that into a generic
 * "Internal server error", losing the 404. Our AllRpcExceptionsFilter converts
 * it into an RpcErrorPayload instead, and the caller converts the payload back
 * into an HttpException with the same status code (rpcErrorToHttpException).
 *
 * Result: a 404 thrown in castings-service reaches the browser as a 404.
 */
import {
  BadGatewayException,
  GatewayTimeoutException,
  HttpException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { TimeoutError } from 'rxjs';

export interface RpcErrorPayload {
  statusCode: number;
  message: string | string[];
  error: string;
  /** Which service produced the error (handy when debugging a chain of calls). */
  service?: string;
}

export function isRpcErrorPayload(value: unknown): value is RpcErrorPayload {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as RpcErrorPayload).statusCode === 'number' &&
    'message' in value
  );
}

/** Server side: any thrown value -> serializable RpcErrorPayload. */
export function toRpcErrorPayload(exception: unknown, service?: string): RpcErrorPayload {
  if (exception instanceof HttpException) {
    const response = exception.getResponse();
    const body = typeof response === 'object' && response !== null ? response : {};
    return {
      statusCode: exception.getStatus(),
      message: (body as { message?: string | string[] }).message ?? exception.message,
      error: (body as { error?: string }).error ?? exception.name,
      service: (body as { service?: string }).service ?? service,
    };
  }
  if (exception instanceof RpcException) {
    const inner = exception.getError();
    if (isRpcErrorPayload(inner)) {
      return { ...inner, service: inner.service ?? service };
    }
    return {
      statusCode: 500,
      message: typeof inner === 'string' ? inner : 'Internal server error',
      error: 'RpcException',
      service,
    };
  }
  return {
    statusCode: 500,
    message: 'Internal server error',
    error: 'InternalServerError',
    service,
  };
}

const CONNECTION_ERROR_CODES = new Set(['ECONNREFUSED', 'ECONNRESET', 'ENOTFOUND', 'EHOSTUNREACH']);

function isConnectionError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const code = (err as NodeJS.ErrnoException).code;
  return (
    (code !== undefined && CONNECTION_ERROR_CODES.has(code)) ||
    /Connection closed|ECONNREFUSED|socket hang up/i.test(err.message)
  );
}

/** Client side: whatever came back from `client.send()` -> HttpException. */
export function rpcErrorToHttpException(
  err: unknown,
  target: string,
  pattern: string,
): HttpException {
  if (err instanceof HttpException) {
    return err;
  }
  if (isRpcErrorPayload(err)) {
    return new HttpException(
      {
        statusCode: err.statusCode,
        message: err.message,
        error: err.error,
        service: err.service ?? target,
      },
      err.statusCode,
    );
  }
  if (err instanceof TimeoutError) {
    return new GatewayTimeoutException(`${target} did not answer "${pattern}" in time`);
  }
  if (isConnectionError(err)) {
    return new ServiceUnavailableException(`${target} is unavailable. Is it running?`);
  }
  return new BadGatewayException(`${target} failed to handle "${pattern}"`);
}
