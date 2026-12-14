/**
 * REST side of messaging: history and a send fallback. Real-time chat goes
 * directly to messaging-service's Socket.IO endpoint (ws://localhost:3200/chat).
 * In production a load balancer routes /socket.io traffic there.
 */
import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, InjectServiceClient, ServiceClient } from '@app/common';
import {
  MessagingPatterns,
  SendMessageDto,
  ServiceName,
  StartConversationDto,
  type ChatMessage,
  type Conversation,
} from '@app/contracts';

@ApiTags('messaging')
@ApiBearerAuth()
@Controller()
export class MessagingController {
  constructor(
    @InjectServiceClient(ServiceName.MESSAGING) private readonly messaging: ServiceClient,
  ) {}

  @Post('conversations')
  @ApiOperation({ summary: 'Start (or reopen) a conversation with someone' })
  start(
    @CurrentUser('id') userId: string,
    @Body() dto: StartConversationDto,
  ): Promise<Conversation> {
    return this.messaging.send(MessagingPatterns.START_CONVERSATION, {
      userId,
      participantId: dto.participantId,
    });
  }

  @Get('conversations')
  list(@CurrentUser('id') userId: string): Promise<Conversation[]> {
    return this.messaging.send(MessagingPatterns.LIST_CONVERSATIONS, { userId });
  }

  @Get('conversations/:id/messages')
  messages(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) conversationId: string,
  ): Promise<ChatMessage[]> {
    return this.messaging.send(MessagingPatterns.LIST_MESSAGES, { userId, conversationId });
  }

  @Post('messages')
  @ApiOperation({ summary: 'Send a message without a WebSocket (fallback)' })
  send(@CurrentUser('id') userId: string, @Body() dto: SendMessageDto): Promise<ChatMessage> {
    return this.messaging.send(MessagingPatterns.SEND_MESSAGE, { userId, data: dto });
  }
}
