import { bootstrapMicroservice } from '@app/common';
import { ServiceName } from '@app/contracts';
import { ParserModule } from './parser.module';

void bootstrapMicroservice(ParserModule, ServiceName.PARSER);
