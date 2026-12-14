import { bootstrapMicroservice } from '@app/common';
import { ServiceName } from '@app/contracts';
import { ModerationModule } from './moderation.module';

void bootstrapMicroservice(ModerationModule, ServiceName.MODERATION);
