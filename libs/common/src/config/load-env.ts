/**
 * Loads `.env` into process.env as early as possible.
 *
 * Why not just rely on @nestjs/config's ConfigModule? ConfigModule reads .env
 * while NestJS builds the module graph. But a microservice's transport options
 * (which port to listen on) are needed BEFORE that, as an argument to
 * NestFactory.createMicroservice(). Node.js 20.12+ reads .env files natively,
 * so no "dotenv" package is needed.
 */
export function loadEnvFile(path = '.env'): void {
  try {
    process.loadEnvFile(path);
  } catch {
    // No .env file: the defaults in code are used. That is fine in development.
  }
}
