/**
 * =============================================================================
 *  messaging-service - a HYBRID application
 * =============================================================================
 * Most services here are pure microservices (NestFactory.createMicroservice).
 * messaging-service must ALSO accept WebSocket connections from browsers and
 * phones for real-time chat. NestJS supports this with a "hybrid application":
 *
 *   1. NestFactory.create(Module)       -> an HTTP server (WebSockets attach to it)
 *   2. app.connectMicroservice(options) -> ALSO listen on the internal transport
 *   3. app.startAllMicroservices()      -> start the transport listener(s)
 *   4. app.listen(port)                 -> start HTTP + WebSocket server
 *
 * The same module, providers and controllers serve both sides: the RPC
 * controller (messaging.controller.ts) and the WebSocket gateway
 * (chat.gateway.ts) share the singleton MessagingService.
 *
 * Global enhancers: app.useGlobalX() applies to the HTTP side only, unless you
 * pass { inheritAppConfig: true } to connectMicroservice(). Here the
 * microservice instance gets its own filter and interceptor instead.
 */
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { MicroserviceOptions } from '@nestjs/microservices';
import {
  AllRpcExceptionsFilter,
  createServerOptions,
  describeTransport,
  loadEnvFile,
  resolveLogLevels,
  RpcLoggingInterceptor,
} from '@app/common';
import { HTTP_PORTS, ServiceName } from '@app/contracts';
import { MessagingModule } from './messaging.module';

async function bootstrap(): Promise<void> {
  loadEnvFile();
  const app = await NestFactory.create(MessagingModule, { logger: resolveLogLevels() });
  app.enableCors({ origin: true, credentials: true });

  // { deferInitialization: true } (Nest 12): by default connectMicroservice()
  // registers the @MessagePattern handlers IMMEDIATELY, and global filters or
  // interceptors added afterwards are ignored (Nest logs "registration must
  // occur before initialization"). Deferring postpones the registration to
  // startAllMicroservices(), so the two lines below take effect.
  const microservice = app.connectMicroservice<MicroserviceOptions>(
    createServerOptions(ServiceName.MESSAGING),
    { deferInitialization: true },
  );
  microservice.useGlobalFilters(new AllRpcExceptionsFilter(ServiceName.MESSAGING));
  microservice.useGlobalInterceptors(new RpcLoggingInterceptor());

  app.enableShutdownHooks();
  await app.startAllMicroservices();

  const port = Number(process.env.MESSAGING_REALTIME_PORT ?? HTTP_PORTS.MESSAGING_REALTIME);
  await app.listen(port);
  const logger = new Logger('Bootstrap');
  logger.log(`messaging-service is listening on ${describeTransport(ServiceName.MESSAGING)}`);
  logger.log(`Socket.IO chat namespace: ws://localhost:${port}/chat`);
}

void bootstrap();
