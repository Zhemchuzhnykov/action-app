import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventBus, newId, nowIso } from '@app/common';
import { Events, type ChatMessage, type Conversation, type SendMessageDto } from '@app/contracts';
import { ConversationsRepository, MessagesRepository } from './messaging.repository';

@Injectable()
export class MessagingService {
  /** Users blocked by moderation (a real system would persist this). */
  private readonly blockedUsers = new Set<string>();

  constructor(
    private readonly conversations: ConversationsRepository,
    private readonly messages: MessagesRepository,
    private readonly events: EventBus,
  ) {}

  async startConversation(userId: string, participantId: string): Promise<Conversation> {
    if (userId === participantId) {
      throw new BadRequestException('You cannot start a conversation with yourself');
    }
    this.assertNotBlocked(userId);
    const [existing] = await this.conversations.findMany(
      (c) => c.participantIds.includes(userId) && c.participantIds.includes(participantId),
    );
    if (existing) {
      return existing;
    }
    const conversation: Conversation = {
      id: newId(),
      participantIds: [userId, participantId],
      createdAt: nowIso(),
    };
    return this.conversations.save(conversation);
  }

  async listConversations(userId: string): Promise<Conversation[]> {
    const items = await this.conversations.findMany((c) => c.participantIds.includes(userId));
    return items.sort((a, b) =>
      (b.lastMessageAt ?? b.createdAt).localeCompare(a.lastMessageAt ?? a.createdAt),
    );
  }

  async listMessages(userId: string, conversationId: string): Promise<ChatMessage[]> {
    await this.getConversationOf(userId, conversationId);
    const items = await this.messages.findMany((m) => m.conversationId === conversationId);
    return items.sort((a, b) => a.sentAt.localeCompare(b.sentAt));
  }

  async sendMessage(
    senderId: string,
    dto: SendMessageDto,
  ): Promise<{ message: ChatMessage; conversation: Conversation }> {
    this.assertNotBlocked(senderId);
    const conversation = await this.getConversationOf(senderId, dto.conversationId);
    const message: ChatMessage = {
      id: newId(),
      conversationId: conversation.id,
      senderId,
      body: dto.body,
      sentAt: nowIso(),
    };
    await this.messages.save(message);
    conversation.lastMessageAt = message.sentAt;
    await this.conversations.save(conversation);
    await this.events.publish(Events.MESSAGE_SENT, {
      message,
      recipientIds: conversation.participantIds.filter((id) => id !== senderId),
    });
    return { message, conversation };
  }

  block(userId: string): void {
    this.blockedUsers.add(userId);
  }

  private assertNotBlocked(userId: string): void {
    if (this.blockedUsers.has(userId)) {
      throw new ForbiddenException('Your account is blocked from messaging');
    }
  }

  private async getConversationOf(userId: string, conversationId: string): Promise<Conversation> {
    const conversation = await this.conversations.findById(conversationId);
    if (!conversation) {
      throw new NotFoundException(`Conversation ${conversationId} not found`);
    }
    if (!conversation.participantIds.includes(userId)) {
      throw new ForbiddenException('You are not a participant of this conversation');
    }
    return conversation;
  }
}
