import { bootstrapMicroservice } from '@app/common';
import { ServiceName } from '@app/contracts';
import { NotificationModule } from './notification.module';

void bootstrapMicroservice(NotificationModule, ServiceName.NOTIFICATION);
