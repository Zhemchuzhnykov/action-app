import { Controller } from '@nestjs/common';
import { EventPattern, MessagePattern, Payload } from '@nestjs/microservices';
import {
  Events,
  UsersPatterns,
  type DomainEvent,
  type UpdateProfileDto,
  type UserProfile,
} from '@app/contracts';
import { UsersService } from './users.service';

@Controller()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @MessagePattern(UsersPatterns.GET_PROFILE)
  getProfile(@Payload('userId') userId: string): Promise<UserProfile> {
    return this.usersService.getProfile(userId);
  }

  @MessagePattern(UsersPatterns.UPDATE_PROFILE)
  updateProfile(
    @Payload() payload: { userId: string; data: UpdateProfileDto },
  ): Promise<UserProfile> {
    return this.usersService.updateProfile(payload.userId, payload.data);
  }

  @EventPattern(Events.USER_REGISTERED)
  async onUserRegistered(@Payload() event: DomainEvent<typeof Events.USER_REGISTERED>) {
    await this.usersService.createFromRegistration(event.payload);
  }

  @EventPattern(Events.VERIFICATION_STATUS_CHANGED)
  async onVerificationChanged(
    @Payload() event: DomainEvent<typeof Events.VERIFICATION_STATUS_CHANGED>,
  ) {
    await this.usersService.setVerification(event.payload.userId, event.payload.status);
  }

  @EventPattern(Events.MEDIA_PROCESSED)
  async onMediaProcessed(@Payload() event: DomainEvent<typeof Events.MEDIA_PROCESSED>) {
    await this.usersService.attachMedia(event.payload.asset);
  }
}
