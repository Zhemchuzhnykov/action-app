/**
 * =============================================================================
 *  SharedConfigModule: a DYNAMIC MODULE that wraps @nestjs/config
 * =============================================================================
 * A normal ("static") module is a class with a @Module({...}) decorator whose
 * metadata is fixed. A DYNAMIC module is returned by a static method (by
 * convention forRoot / register / forFeature) and can be configured with
 * arguments at import time:
 *
 *   @Module({ imports: [SharedConfigModule.forRoot()] })
 *
 * The method returns a `DynamicModule` object: the same keys as @Module()
 * (imports, providers, exports...) plus `module`, the class it belongs to.
 *
 * Every app imports SharedConfigModule.forRoot() so they all read configuration
 * the same way.
 */
import { DynamicModule, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DEV_JWT_SECRET, jwtConfig, rpcConfig } from './configs';

/**
 * Runs once at startup with all env vars. Throwing here stops the app, which is
 * what you want when configuration is dangerously wrong.
 */
function validateEnvironment(config: Record<string, unknown>): Record<string, unknown> {
  const isProduction = config.NODE_ENV === 'production';
  if (isProduction && (!config.JWT_SECRET || config.JWT_SECRET === DEV_JWT_SECRET)) {
    throw new Error('JWT_SECRET must be set to a strong secret in production.');
  }
  return config;
}

@Module({})
export class SharedConfigModule {
  static forRoot(): DynamicModule {
    return {
      module: SharedConfigModule,
      imports: [
        ConfigModule.forRoot({
          // isGlobal: ConfigService (and the namespaces in `load`) can be
          // injected in EVERY module without importing ConfigModule again.
          isGlobal: true,
          // cache: values read from process.env are cached (faster get()).
          cache: true,
          envFilePath: ['.env'],
          load: [jwtConfig, rpcConfig],
          validate: validateEnvironment,
        }),
      ],
    };
  }
}
