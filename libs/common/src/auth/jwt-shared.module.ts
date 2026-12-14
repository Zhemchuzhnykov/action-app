/**
 * JwtSharedModule: configures @nestjs/jwt the same way for every app that signs
 * (auth-service) or verifies (api-gateway, admin-api, messaging-service)
 * tokens.
 *
 * JwtModule.registerAsync({ inject, useFactory }) is the common "async
 * configuration" pattern of NestJS modules: the options are produced by a
 * factory that can inject other providers, here the typed `jwt` config
 * namespace (see config/configs.ts).
 */
import { DynamicModule, Module } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { jwtConfig } from '../config/configs';

@Module({})
export class JwtSharedModule {
  static register(): DynamicModule {
    const jwtModule = JwtModule.registerAsync({
      inject: [jwtConfig.KEY],
      useFactory: (jwt: ConfigType<typeof jwtConfig>) => ({
        secret: jwt.secret,
        signOptions: { expiresIn: jwt.accessTokenTtlSeconds },
      }),
    });
    return { module: JwtSharedModule, imports: [jwtModule], exports: [jwtModule] };
  }
}
