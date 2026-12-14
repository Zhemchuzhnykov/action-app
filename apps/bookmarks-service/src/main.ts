import { bootstrapMicroservice } from '@app/common';
import { ServiceName } from '@app/contracts';
import { BookmarksModule } from './bookmarks.module';

void bootstrapMicroservice(BookmarksModule, ServiceName.BOOKMARKS);
