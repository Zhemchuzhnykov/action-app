/**
 * users-service: role-based profiles, media links, profile completeness.
 * Structure mirrors castings-service (read its files for detailed comments).
 */
import { Module } from '@nestjs/common';
import { EventBusModule, HealthModule, SharedConfigModule } from '@app/common';
import { ServiceName } from '@app/contracts';
import { InMemoryProfilesRepository, ProfilesRepository } from './profiles.repository';
import { ProfileCompletenessCalculator } from './profile-completeness.calculator';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [
    SharedConfigModule.forRoot(),
    EventBusModule.forRoot({ service: ServiceName.USERS }),
    HealthModule.register(ServiceName.USERS),
  ],
  controllers: [UsersController],
  providers: [
    UsersService,
    ProfileCompletenessCalculator,
    { provide: ProfilesRepository, useClass: InMemoryProfilesRepository },
  ],
})
export class UsersModule {}
