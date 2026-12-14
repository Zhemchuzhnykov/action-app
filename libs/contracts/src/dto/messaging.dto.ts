import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUUID, Length } from 'class-validator';

export class StartConversationDto {
  @ApiProperty({ format: 'uuid', description: 'The user you want to talk to' })
  @IsUUID()
  participantId: string;
}

/** Used both by the REST endpoint and by the WebSocket "message:send" event. */
export class SendMessageDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  conversationId: string;

  @ApiProperty({ example: 'Hi! Are you available for a self-tape this week?' })
  @IsString()
  @Length(1, 2000)
  body: string;
}
