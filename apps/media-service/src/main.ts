import { bootstrapMicroservice } from '@app/common';
import { ServiceName } from '@app/contracts';
import { MediaModule } from './media.module';

void bootstrapMicroservice(MediaModule, ServiceName.MEDIA);
