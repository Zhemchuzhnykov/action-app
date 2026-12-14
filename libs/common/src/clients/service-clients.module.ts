/**
 * =============================================================================
 *  ServiceClientsModule: giving a class a client for another service
 * =============================================================================
 * Usage, in any module that needs to call other services:
 *
 *   @Module({
 *     imports: [ServiceClientsModule.register([ServiceName.CASTINGS])],
 *     controllers: [CastingsController],
 *   })
 *   export class CastingsModule {}
 *
 *   // then, in CastingsController:
 *   constructor(
 *     @InjectServiceClient(ServiceName.CASTINGS) private readonly castings: ServiceClient,
 *   ) {}
 *
 * NestJS concepts in this file:
 *
 *  - DYNAMIC MODULE: `register([...])` returns module metadata built from its
 *    arguments, so each feature module asks only for the clients it needs.
 *
 *  - ClientsModule.registerAsync(): NestJS's built-in module that creates
 *    `ClientProxy` instances and registers each one as a provider under the
 *    `name` you give it (here the service name, e.g. 'castings-service').
 *    "Async" means the options come from a factory that can inject other
 *    providers (ConfigService here) instead of being hard-coded.
 *
 *  - FACTORY PROVIDER: `{ provide: TOKEN, useFactory: fn, inject: [A, B] }`
 *    NestJS resolves A and B first, calls fn(a, b) and registers the result
 *    under TOKEN. We use it to wrap each ClientProxy in a ServiceClient.
 *
 *  - CUSTOM INJECTION TOKENS: classes are their own tokens, but a ServiceClient
 *    for castings and one for users have the same class, so each gets a string
 *    token ('castings-service:client'). @Inject(token) asks for that provider.
 *
 *  - CUSTOM DECORATOR: InjectServiceClient() is just @Inject() with the token
 *    computed for you; decorators are ordinary functions that can be composed.
 */
import { DynamicModule, Inject, Module, type Provider } from '@nestjs/common';
import { ConfigService, type ConfigType } from '@nestjs/config';
import { ClientsModule, type ClientProxy } from '@nestjs/microservices';
import type { ServiceName } from '@app/contracts';
import { rpcConfig } from '../config/configs';
import { createClientOptions } from '../transport/transport.factory';
import { ServiceClient } from './service-client';

/** DI token of the ServiceClient wrapper for `service`. */
export const serviceClientToken = (service: ServiceName): string => `${service}:client`;

/** Parameter decorator: injects the ServiceClient for `service`. */
export const InjectServiceClient = (service: ServiceName): ParameterDecorator =>
  Inject(serviceClientToken(service));

/** Parameter decorator: injects the raw NestJS ClientProxy for `service`. */
export const InjectClientProxy = (service: ServiceName): ParameterDecorator => Inject(service);

@Module({})
export class ServiceClientsModule {
  static register(services: ServiceName[]): DynamicModule {
    const clientsModule = ClientsModule.registerAsync(
      services.map((service) => ({
        name: service, // the DI token of this ClientProxy
        inject: [ConfigService], // available because ConfigModule is global
        useFactory: (config: ConfigService) =>
          createClientOptions(service, (key) => config.get<string>(key)),
      })),
    );

    const wrappers: Provider[] = services.map((service) => ({
      provide: serviceClientToken(service),
      inject: [service, rpcConfig.KEY],
      useFactory: (proxy: ClientProxy, rpc: ConfigType<typeof rpcConfig>) =>
        new ServiceClient(service, proxy, rpc.timeoutMs),
    }));

    return {
      module: ServiceClientsModule,
      imports: [clientsModule],
      providers: wrappers,
      // `exports` decides what the IMPORTING module can inject. Providers that
      // are not exported stay private to this module (encapsulation).
      exports: [clientsModule, ...wrappers],
    };
  }
}
