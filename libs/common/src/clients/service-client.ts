/**
 * ServiceClient: a thin, friendlier wrapper around NestJS's `ClientProxy`.
 *
 * `ClientProxy` is the NestJS class that sends messages to another
 * microservice:
 *   proxy.send(pattern, data)  -> Observable of the response (request-response)
 *   proxy.emit(pattern, data)  -> Observable that completes when sent (event)
 *
 * Observables are lazy and stream-shaped; most callers just want one answer.
 * This wrapper converts the Observable into a Promise (firstValueFrom), adds a
 * timeout, and turns remote errors into HttpExceptions with the right status.
 *
 * This file is plain TypeScript, no decorators: instances are created by a
 * FACTORY PROVIDER in ServiceClientsModule.
 */
import type { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout } from 'rxjs';
import { SharedPatterns, type ServiceHealth, type ServiceName } from '@app/contracts';
import { rpcErrorToHttpException } from '../rpc/rpc-error';

export class ServiceClient {
  constructor(
    readonly service: ServiceName,
    private readonly proxy: ClientProxy,
    private readonly timeoutMs: number,
  ) {}

  /** Request-response call. Resolves with the remote handler's return value. */
  async send<TResult, TPayload = unknown>(pattern: string, payload: TPayload): Promise<TResult> {
    try {
      return await firstValueFrom(
        this.proxy.send<TResult, TPayload>(pattern, payload).pipe(timeout(this.timeoutMs)),
      );
    } catch (err) {
      throw rpcErrorToHttpException(err, this.service, pattern);
    }
  }

  /** Calls the shared health pattern every service implements. */
  async ping(timeoutMs = 1500): Promise<ServiceHealth> {
    try {
      return await firstValueFrom(
        this.proxy.send<ServiceHealth>(SharedPatterns.HEALTH, {}).pipe(timeout(timeoutMs)),
      );
    } catch (err) {
      return {
        service: this.service,
        status: 'down',
        timestamp: new Date().toISOString(),
        error: rpcErrorToHttpException(err, this.service, SharedPatterns.HEALTH).message,
      };
    }
  }
}
