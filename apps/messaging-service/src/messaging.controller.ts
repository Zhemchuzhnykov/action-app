/**
 * RPC side of the hybrid app. Note how it injects ChatGateway: providers are
 * shared, so an event arriving over TCP can be pushed to WebSocket clients.
 */
import { Controller } from '@nestjs/common';
import { EventPattern, MessagePattern, Payload } from '@nestjs/microservices';
import {
  Events,
  MessagingPatterns,
  type ChatMessage,
  type Conversation,
  type DomainEvent,
  type SendMessageDto,
} from '@app/contracts';
import { ChatGateway } from './chat.gateway';
import { MessagingService } from './messaging.service';

@Controller()
export class MessagingController {
  constructor(
    private readonly messaging: MessagingService,
    private readonly chat: ChatGateway,
  ) {}

  @MessagePattern(MessagingPatterns.START_CONVERSATION)
  start(@Payload() p: { userId: string; participantId: string }): Promise<Conversation> {
    return this.messaging.startConversation(p.userId, p.participantId);
  }

  @MessagePattern(MessagingPatterns.LIST_CONVERSATIONS)
  listConversations(@Payload('userId') userId: string): Promise<Conversation[]> {
    return this.messaging.listConversations(userId);
  }

  @MessagePattern(MessagingPatterns.LIST_MESSAGES)
  listMessages(@Payload() p: { userId: string; conversationId: string }): Promise<ChatMessage[]> {
    return this.messaging.listMessages(p.userId, p.conversationId);
  }

  /** REST fallback for clients without a socket; still pushes in real time. */
  @MessagePattern(MessagingPatterns.SEND_MESSAGE)
  async send(@Payload() p: { userId: string; data: SendMessageDto }): Promise<ChatMessage> {
    const { message, conversation } = await this.messaging.sendMessage(p.userId, p.data);
    for (const participantId of conversation.participantIds) {
      this.chat.pushToUser(participantId, 'message:new', message);
    }
    return message;
  }

  /** notification-service created an in-app notification: push it live. */
  @EventPattern(Events.IN_APP_NOTIFICATION_CREATED)
  onInAppNotification(@Payload() event: DomainEvent<typeof Events.IN_APP_NOTIFICATION_CREATED>) {
    const { notification } = event.payload;
    this.chat.pushToUser(notification.userId, 'notification', notification);
  }

  @EventPattern(Events.USER_BLOCKED)
  onUserBlocked(@Payload() event: DomainEvent<typeof Events.USER_BLOCKED>) {
    this.messaging.block(event.payload.userId);
  }
}
