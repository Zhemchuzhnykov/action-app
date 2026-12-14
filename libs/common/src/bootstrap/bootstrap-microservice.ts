/**
 * =============================================================================
 *  bootstrapMicroservice(): how every microservice starts
 * =============================================================================
 * A NestJS app starts in `main.ts` by asking `NestFactory` to build the
 * application from a ROOT MODULE. NestFactory then:
 *   1. scans the module graph (imports -> providers -> controllers),
 *   2. creates every provider and injects dependencies (the DI container),
 *   3. registers handlers (@MessagePattern / @EventPattern for microservices,
 *      @Get / @Post for HTTP),
 *   4. calls lifecycle hooks (onModuleInit, onApplicationBootstrap).
 *
 * There are two factories:
 *   NestFactory.create(AppModule)                 -> HTTP application
 *   NestFactory.createMicroservice(AppModule, {}) -> message-driven application
 *     that listens on a transport (TCP here) instead of HTTP.
 *
 * All 19 domain services share this function so they start the same way.
 * (messaging-service is a "hybrid" app and has its own main.ts.)
 */
import { Logger, type INestMicroservice, type Type } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { MicroserviceOptions } from '@nestjs/microservices';
import type { ServiceName } from '@app/contracts';
import { loadEnvFile } from '../config/load-env';
import { RpcLoggingInterceptor } from '../interceptors/rpc-logging.interceptor';
import { AllRpcExceptionsFilter } from '../rpc/all-rpc-exceptions.filter';
import { createServerOptions, describeTransport } from '../transport/transport.factory';
import { resolveLogLevels } from './log-levels';

export async function bootstrapMicroservice(
  rootModule: Type<unknown>,
  service: ServiceName,
): Promise<INestMicroservice> {
  loadEnvFile();

  // The generic parameter tells TypeScript which options shape to expect.
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(rootModule, {
    ...createServerOptions(service),
    logger: resolveLogLevels(),
  });

  // "Global" enhancers apply to every handler of this app.
  app.useGlobalFilters(new AllRpcExceptionsFilter(service));
  app.useGlobalInterceptors(new RpcLoggingInterceptor());

  // Makes NestJS listen for SIGTERM/SIGINT and run onModuleDestroy /
  // onApplicationShutdown hooks, so connections close cleanly (important in
  // Docker/Kubernetes, which send SIGTERM before stopping a container).
  app.enableShutdownHooks();

  await app.listen();
  new Logger('Bootstrap').log(`${service} is listening on ${describeTransport(service)}`);
  return app;
}
