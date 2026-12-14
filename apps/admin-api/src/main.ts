/**
 * =============================================================================
 *  ADMIN API - back-office REST API (service 20 in "Backend Services")
 * =============================================================================
 * A SECOND, separate HTTP application, not a set of routes inside the public
 * gateway. Why a separate app?
 *  - It can run on an internal network / VPN only, with its own scaling,
 *    rate limits and audit logging, without touching the public API.
 *  - Its Swagger docs are not published to everyone.
 *  - A bug or an overload in the back office cannot take the public API down.
 *
 * Admins sign in through the PUBLIC gateway (POST /api/v1/auth/login) and use
 * that access token here: both apps verify JWTs with the same JwtSharedModule
 * and secret, so a token works for both. Only role "admin" gets through.
 *
 * The bootstrap is the same as the gateway's (see apps/api-gateway/src/main.ts
 * for the detailed comments), with prefix /admin and Swagger at /admin/docs.
 */
import { Logger, ValidationPipe, VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { loadEnvFile, resolveLogLevels } from '@app/common';
import { HTTP_PORTS } from '@app/contracts';
import { AdminModule } from './admin.module';

async function bootstrap(): Promise<void> {
  loadEnvFile();
  const app = await NestFactory.create(AdminModule, { logger: resolveLogLevels() });

  app.setGlobalPrefix('admin'); // -> /admin/v1/moderation/queue
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );

  const openApiConfig = new DocumentBuilder()
    .setTitle('Action! admin API')
    .setDescription('Back office: moderation, verification, users, aggregation and analytics.')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  // A path under the global prefix keeps everything of the back office under /admin.
  SwaggerModule.setup('admin/docs', app, () => SwaggerModule.createDocument(app, openApiConfig));

  app.enableShutdownHooks();

  const port = Number(process.env.ADMIN_API_PORT ?? HTTP_PORTS.ADMIN_API);
  await app.listen(port);
  const logger = new Logger('Bootstrap');
  logger.log(`admin-api listening on http://localhost:${port}/admin`);
  logger.log(`OpenAPI docs: http://localhost:${port}/admin/docs`);
}

void bootstrap();
