/** messaging-service: one-to-one chat over WebSockets + live notification push. */
import { Module } from '@nestjs/common';
import { EventBusModule, HealthModule, JwtSharedModule, SharedConfigModule } from '@app/common';
import { ServiceName } from '@app/contracts';
import { ChatGateway } from './chat.gateway';
import { MessagingController } from './messaging.controller';
import { MessagingService } from './messaging.service';
import {
  ConversationsRepository,
  InMemoryConversationsRepository,
  InMemoryMessagesRepository,
  MessagesRepository,
} from './messaging.repository';

@Module({
  imports: [
    SharedConfigModule.forRoot(),
    EventBusModule.forRoot({ service: ServiceName.MESSAGING }),
    HealthModule.register(ServiceName.MESSAGING),
    // The WebSocket gateway verifies the same JWTs the API gateway issues.
    JwtSharedModule.register(),
  ],
  controllers: [MessagingController],
  providers: [
    MessagingService,
    // A WebSocket GATEWAY is a provider: list it here and NestJS starts it.
    ChatGateway,
    { provide: ConversationsRepository, useClass: InMemoryConversationsRepository },
    { provide: MessagesRepository, useClass: InMemoryMessagesRepository },
  ],
})
export class MessagingModule {}
