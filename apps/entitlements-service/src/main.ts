import { bootstrapMicroservice } from '@app/common';
import { ServiceName } from '@app/contracts';
import { EntitlementsModule } from './entitlements.module';

void bootstrapMicroservice(EntitlementsModule, ServiceName.ENTITLEMENTS);
