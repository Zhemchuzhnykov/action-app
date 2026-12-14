import { bootstrapMicroservice } from '@app/common';
import { ServiceName } from '@app/contracts';
import { SearchModule } from './search.module';

void bootstrapMicroservice(SearchModule, ServiceName.SEARCH);
