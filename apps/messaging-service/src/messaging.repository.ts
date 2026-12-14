import { Injectable } from '@nestjs/common';
import { InMemoryRepository, Repository } from '@app/common';
import type { ChatMessage, Conversation } from '@app/contracts';

export abstract class ConversationsRepository extends Repository<Conversation> {}

@Injectable()
export class InMemoryConversationsRepository
  extends InMemoryRepository<Conversation>
  implements ConversationsRepository {}

export abstract class MessagesRepository extends Repository<ChatMessage> {}

@Injectable()
export class InMemoryMessagesRepository
  extends InMemoryRepository<ChatMessage>
  implements MessagesRepository {}
