/**
 * verification-service: ID and link checks, verified badges.
 *
 * Two pluggable "ports": LinkChecker (automatic checks of portfolio links) and
 * IdentityProvider (ID documents). Today identity checks go to manual review;
 * a KYC vendor (Onfido, Veriff, Sumsub...) can be plugged in later by writing
 * another IdentityProvider and changing `useClass`.
 */
import { Module } from '@nestjs/common';
import { EventBusModule, HealthModule, SharedConfigModule } from '@app/common';
import { ServiceName } from '@app/contracts';
import { IdentityProvider, ManualReviewIdentityProvider } from './identity.provider';
import { LinkChecker } from './link-checker';
import { VerificationController } from './verification.controller';
import { InMemoryVerificationRepository, VerificationRepository } from './verification.repository';
import { VerificationService } from './verification.service';

@Module({
  imports: [
    SharedConfigModule.forRoot(),
    EventBusModule.forRoot({ service: ServiceName.VERIFICATION }),
    HealthModule.register(ServiceName.VERIFICATION),
  ],
  controllers: [VerificationController],
  providers: [
    VerificationService,
    LinkChecker,
    { provide: IdentityProvider, useClass: ManualReviewIdentityProvider },
    { provide: VerificationRepository, useClass: InMemoryVerificationRepository },
  ],
})
export class VerificationModule {}
