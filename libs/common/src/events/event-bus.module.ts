/**
 * EventBusModule.forRoot({ service }) - a GLOBAL dynamic module.
 *
 * `global: true` registers its exported providers in the global scope, so any
 * module of the app can inject `EventBus` without importing EventBusModule
 * again. Use global modules sparingly: they hide dependencies. Cross-cutting
 * infrastructure (config, logging, event bus) is the typical exception.
 */
import { DynamicModule, Module } from '@nestjs/common';
import {
  DirectFanOutEventBus,
  EVENT_BUS_OPTIONS,
  EventBus,
  type EventBusOptions,
} from './event-bus';

@Module({})
export class EventBusModule {
  static forRoot(options: EventBusOptions): DynamicModule {
    return {
      module: EventBusModule,
      global: true,
      providers: [
        // VALUE PROVIDER: registers a ready-made value under a token.
        { provide: EVENT_BUS_OPTIONS, useValue: options },
        // CLASS PROVIDER: "when someone asks for EventBus, build a
        // DirectFanOutEventBus". Swap the class here to change the transport.
        { provide: EventBus, useClass: DirectFanOutEventBus },
      ],
      exports: [EventBus],
    };
  }
}
