/**
 * A FEATURE MODULE of the gateway. Each domain (auth, castings, projects...)
 * gets its own module that:
 *  - imports a client ONLY for the service(s) it talks to,
 *  - declares the controller with that domain's HTTP routes.
 * The root AppModule imports all feature modules.
 */
import { Module } from '@nestjs/common';
import { ServiceClientsModule } from '@app/common';
import { ServiceName } from '@app/contracts';
import { AuthController } from './auth.controller';

@Module({
  imports: [ServiceClientsModule.register([ServiceName.AUTH])],
  controllers: [AuthController],
})
export class AuthModule {}
