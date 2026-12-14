/**
 * =============================================================================
 *  EventBus: publishing domain events (see libs/contracts/src/events.ts)
 * =============================================================================
 * Services depend on the ABSTRACT class `EventBus`, never on a concrete
 * implementation:
 *
 *   constructor(private readonly events: EventBus) {}
 *   await this.events.publish(Events.CASTING_PUBLISHED, { casting });
 *
 * Why an abstract CLASS and not a TypeScript interface? NestJS's DI container
 * resolves constructor parameters from their runtime type (emitted by the
 * TypeScript compiler as "design:paramtypes" metadata). Interfaces do not exist
 * at runtime, but abstract classes do, so an abstract class can be used
 * directly as an injection token. EventBusModule binds the token to a concrete
 * class:
 *   { provide: EventBus, useClass: DirectFanOutEventBus }
 * Changing that one line (for example to a RabbitMQ or Kafka implementation)
 * changes how every service publishes events, without touching their code.
 * This is the "ports and adapters" idea that keeps future integrations easy.
 */
import { Inject, Injectable, Logger, type OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientProxyFactory, type ClientProxy } from '@nestjs/microservices';
import { lastValueFrom } from 'rxjs';
import {
  EVENT_SUBSCRIPTIONS,
  type DomainEvent,
  type DomainEventName,
  type DomainEventPayloads,
  type ServiceName,
} from '@app/contracts';
import { createClientOptions } from '../transport/transport.factory';
import { newId, nowIso } from '../utils/ids';

export interface EventBusOptions {
  /** The service that publishes (stored in each event's `source`). */
  service: ServiceName;
}

/** Token for the options object (a plain object cannot be a token itself). */
export const EVENT_BUS_OPTIONS = Symbol('EVENT_BUS_OPTIONS');

export abstract class EventBus {
  abstract publish<N extends DomainEventName>(
    name: N,
    payload: DomainEventPayloads[N],
  ): Promise<void>;
}

/**
 * Development implementation: delivers the event to every subscriber listed in
 * EVENT_SUBSCRIPTIONS with `ClientProxy.emit()`, over the configured transport.
 *
 * Limitations a real broker removes: if a subscriber is down, the event is lost
 * (we only log a warning), and there are no retries or replays.
 */
@Injectable()
export class DirectFanOutEventBus extends EventBus implements OnApplicationShutdown {
  private readonly logger = new Logger('EventBus');
  private readonly clients = new Map<ServiceName, ClientProxy>();

  // Two injection styles side by side:
  //  - @Inject(EVENT_BUS_OPTIONS): the token is a Symbol, so we name it;
  //  - ConfigService: a class, so its type is enough for NestJS to find it.
  constructor(
    @Inject(EVENT_BUS_OPTIONS) private readonly options: EventBusOptions,
    private readonly config: ConfigService,
  ) {
    super();
  }

  async publish<N extends DomainEventName>(
    name: N,
    payload: DomainEventPayloads[N],
  ): Promise<void> {
    const event: DomainEvent<N> = {
      id: newId(),
      name,
      source: this.options.service,
      occurredAt: nowIso(),
      payload,
    };
    const subscribers: readonly ServiceName[] = EVENT_SUBSCRIPTIONS[name];
    this.logger.log(`-> publish "${name}" to [${subscribers.join(', ') || 'no subscribers'}]`);

    await Promise.all(
      subscribers.map(async (subscriber) => {
        try {
          // emit() = fire-and-forget. The Observable completes once the
          // message is written to the socket; it carries no response.
          await lastValueFrom(this.clientFor(subscriber).emit(name, event), {
            defaultValue: undefined,
          });
        } catch (err) {
          this.logger.warn(
            `Could not deliver "${name}" to ${subscriber} (${(err as Error).message}). ` +
              'A durable message broker would keep it until the subscriber is back.',
          );
        }
      }),
    );
  }

  private clientFor(service: ServiceName): ClientProxy {
    let client = this.clients.get(service);
    if (!client) {
      // ClientProxyFactory creates a ClientProxy WITHOUT the DI container,
      // which is handy when the set of targets is only known at runtime.
      client = ClientProxyFactory.create(
        createClientOptions(service, (key) => this.config.get<string>(key)),
      );
      this.clients.set(service, client);
    }
    return client;
  }

  /** LIFECYCLE HOOK: NestJS calls this on shutdown (enableShutdownHooks()). */
  async onApplicationShutdown(): Promise<void> {
    await Promise.all([...this.clients.values()].map((client) => client.close()));
  }
}
