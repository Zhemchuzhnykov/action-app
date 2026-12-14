/**
 * =============================================================================
 *  TRANSPORT FACTORY: the one place that decides HOW services talk
 * =============================================================================
 * NestJS microservices are transport-agnostic. The same @MessagePattern and
 * @EventPattern handlers work over TCP, Redis, NATS, RabbitMQ (RMQ), Kafka,
 * MQTT or gRPC. Only the options object passed to
 * `NestFactory.createMicroservice()` (server side) and to
 * `ClientsModule` / `ClientProxyFactory` (client side) changes.
 *
 * Centralising it here means switching the whole platform from TCP to a real
 * broker is a configuration change (TRANSPORT=rmq), not a code change.
 *
 *   - "tcp" (default): built into @nestjs/microservices and needs no
 *     infrastructure, so it is ideal for this boilerplate. Point to point.
 *   - "rmq": RabbitMQ. Needs `npm i amqplib amqp-connection-manager` and a
 *     running broker (RABBITMQ_URL). Each service consumes its own durable queue
 *     named after the service, so messages survive restarts.
 *
 * Other transports can be added in the same way.
 */
import { Transport, type ClientOptions, type MicroserviceOptions } from '@nestjs/microservices';
import {
  getServiceAddress,
  processEnvLookup,
  type EnvLookup,
  type ServiceName,
} from '@app/contracts';

export type TransportKind = 'tcp' | 'rmq';

export function getTransportKind(env: EnvLookup = processEnvLookup): TransportKind {
  const kind = (env('TRANSPORT') ?? 'tcp').toLowerCase();
  if (kind !== 'tcp' && kind !== 'rmq') {
    throw new Error(`Unsupported TRANSPORT "${kind}". Use "tcp" or "rmq".`);
  }
  return kind;
}

function rabbitMqOptions(service: ServiceName, env: EnvLookup) {
  return {
    transport: Transport.RMQ as const,
    options: {
      urls: [env('RABBITMQ_URL') ?? 'amqp://localhost:5672'],
      queue: service,
      queueOptions: { durable: true },
    },
  };
}

/** Options for the SERVER side: how a service listens for messages. */
export function createServerOptions(
  service: ServiceName,
  env: EnvLookup = processEnvLookup,
): MicroserviceOptions {
  if (getTransportKind(env) === 'rmq') {
    return rabbitMqOptions(service, env);
  }
  const { port } = getServiceAddress(service, env);
  return {
    transport: Transport.TCP,
    // 0.0.0.0 = accept connections on every network interface (needed in Docker).
    options: { host: env('SERVICE_LISTEN_HOST') ?? '0.0.0.0', port },
  };
}

/** Options for the CLIENT side: how to reach `service`. */
export function createClientOptions(
  service: ServiceName,
  env: EnvLookup = processEnvLookup,
): ClientOptions {
  if (getTransportKind(env) === 'rmq') {
    return rabbitMqOptions(service, env);
  }
  const { host, port } = getServiceAddress(service, env);
  return { transport: Transport.TCP, options: { host, port } };
}

/** Human-readable description for startup logs. */
export function describeTransport(service: ServiceName, env: EnvLookup = processEnvLookup): string {
  if (getTransportKind(env) === 'rmq') {
    return `RabbitMQ queue "${service}"`;
  }
  return `TCP port ${getServiceAddress(service, env).port}`;
}
