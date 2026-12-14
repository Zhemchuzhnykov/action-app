/**
 * =============================================================================
 *  API GATEWAY - the single public entry point (HTTP/REST)
 * =============================================================================
 * Web and mobile clients never talk to microservices directly. They call this
 * gateway over HTTP; it authenticates the request, validates input, applies
 * rate limits, and forwards the work to the right service over the internal
 * transport (TCP by default). This is the "API gateway / backend-for-frontend"
 * pattern from the architecture document.
 *
 * NestFactory.create(AppModule) builds an HTTP application (Express under the
 * hood via @nestjs/platform-express; Fastify is the alternative adapter).
 * Everything below configures that app before it starts listening.
 */
import { Logger, ValidationPipe, VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { loadEnvFile, resolveLogLevels } from '@app/common';
import { HTTP_PORTS } from '@app/contracts';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  loadEnvFile();

  const app = await NestFactory.create(AppModule, {
    // Keeps the unparsed request body on req.rawBody. Needed to verify the
    // signature of payment webhooks (see payments/webhooks.controller.ts).
    rawBody: true,
    logger: resolveLogLevels(),
  });

  // Every route starts with /api ...
  app.setGlobalPrefix('api');

  // ... followed by a version: /api/v1/castings. URI versioning lets v2
  // controllers live next to v1 ones (@Controller({ path, version: '2' })).
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });

  app.enableCors({
    origin: process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(',') : true,
    credentials: true,
  });

  // GLOBAL PIPE: validates and transforms every @Body(), @Query(), @Param()
  // that is typed with a DTO class (see libs/contracts/src/dto/common.dto.ts).
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // strip properties that have no decorator in the DTO
      forbidNonWhitelisted: true, // ...or rather reject the request with 400
      transform: true, // give handlers real DTO instances, convert "20" -> 20
    }),
  );

  // OpenAPI (Swagger) documentation, generated from the controllers'
  // decorators and the DTOs' @ApiProperty() metadata. Open /docs in a browser.
  const openApiConfig = new DocumentBuilder()
    .setTitle('Action! public API')
    .setDescription(
      'Public REST API of the Action! platform (film talent, castings, projects and teams). ' +
        'Click "Authorize" and paste the accessToken from /auth/login.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, openApiConfig));

  app.enableShutdownHooks();

  const port = Number(process.env.API_GATEWAY_PORT ?? HTTP_PORTS.API_GATEWAY);
  await app.listen(port);
  const logger = new Logger('Bootstrap');
  logger.log(`api-gateway listening on http://localhost:${port}/api`);
  logger.log(`OpenAPI docs: http://localhost:${port}/docs`);
}

void bootstrap();
