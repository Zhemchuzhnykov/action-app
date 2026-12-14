/**
 * =============================================================================
 *  WEBSOCKET GATEWAY (real-time chat over Socket.IO)
 * =============================================================================
 * In NestJS a "gateway" is a class decorated with @WebSocketGateway(). It is a
 * provider, so it supports dependency injection like any service.
 * (The word is unrelated to the "API gateway" app.)
 *
 *  @WebSocketGateway({ namespace: 'chat' })  clients connect to /chat on the
 *        app's HTTP port. With @nestjs/platform-socket.io the protocol is
 *        Socket.IO; @nestjs/platform-ws offers plain WebSockets.
 *  @WebSocketServer()     injects the underlying server (here the /chat Namespace).
 *  @SubscribeMessage('x') handles the client event 'x'. The return value is sent
 *        back as the ACKNOWLEDGEMENT (the client's emitWithAck() resolves with it).
 *  @MessageBody()         the event's data (like @Body() in HTTP).
 *  @ConnectedSocket()     the client socket that sent the event.
 *  OnGatewayConnection / OnGatewayDisconnect  lifecycle interfaces called when
 *        a client connects or leaves.
 *
 * Pipes, guards, interceptors and filters work in gateways too (@UsePipes,
 * @UseFilters...), but errors must be WsException instead of HttpException.
 *
 * Client protocol:
 *   connect:  io('http://localhost:3200/chat', { auth: { token: '<JWT>' } })
 *   send:     socket.emitWithAck('message:send', { conversationId, body })
 *   receive:  socket.on('message:new', msg) and socket.on('notification', n)
 */
import { Logger, UseFilters, UsePipes, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
  type OnGatewayConnection,
  type OnGatewayDisconnect,
} from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';
import { extractBearerToken } from '@app/common';
import { SendMessageDto, type AuthUser, type ChatMessage, type JwtPayload } from '@app/contracts';
import { MessagingService } from './messaging.service';
import { WsHttpExceptionsFilter } from './ws-exceptions.filter';

/** Every user joins a private room; pushing to the room reaches all their devices. */
const userRoom = (userId: string) => `user:${userId}`;

@WebSocketGateway({ namespace: 'chat', cors: { origin: true, credentials: true } })
@UseFilters(new WsHttpExceptionsFilter())
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(ChatGateway.name);

  @WebSocketServer()
  private readonly server: Namespace;

  constructor(
    private readonly jwt: JwtService,
    private readonly messaging: MessagingService,
  ) {}

  /** Authenticate during the handshake; reject the socket if the token is bad. */
  async handleConnection(client: Socket): Promise<void> {
    const token =
      (client.handshake.auth?.token as string | undefined) ??
      extractBearerToken(client.handshake.headers.authorization);
    try {
      if (!token) throw new Error('missing token');
      const payload = await this.jwt.verifyAsync<JwtPayload>(token);
      const user: AuthUser = { id: payload.sub, email: payload.email, role: payload.role };
      client.data.user = user;
      await client.join(userRoom(user.id));
      this.logger.log(`${user.email} connected (socket ${client.id})`);
    } catch {
      client.emit('exception', { status: 401, message: 'Unauthorized' });
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket): void {
    const user = client.data.user as AuthUser | undefined;
    if (user) this.logger.log(`${user.email} disconnected (socket ${client.id})`);
  }

  // A pipe on a WebSocket handler: same ValidationPipe, but its errors must be
  // WsExceptions, hence the custom exceptionFactory.
  @UsePipes(
    new ValidationPipe({
      whitelist: true,
      exceptionFactory: (errors) =>
        new WsException({
          status: 400,
          message: errors.flatMap((e) => Object.values(e.constraints ?? {})),
        }),
    }),
  )
  @SubscribeMessage('message:send')
  async onSendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: SendMessageDto,
  ): Promise<ChatMessage> {
    const user = client.data.user as AuthUser;
    const { message, conversation } = await this.messaging.sendMessage(user.id, dto);
    for (const participantId of conversation.participantIds) {
      this.pushToUser(participantId, 'message:new', message);
    }
    return message; // becomes the acknowledgement
  }

  /** Used by the RPC controller too (e.g. live notifications). */
  pushToUser(userId: string, event: string, data: unknown): void {
    this.server.to(userRoom(userId)).emit(event, data);
  }
}
