import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsIn, IsUUID, ValidateIf } from 'class-validator';
import { BoostTarget, PaymentKind, PlanTier } from '../enums';

export const PAID_PLANS = [PlanTier.PRO, PlanTier.STUDIO];

export class CreateCheckoutDto {
  @ApiProperty({ enum: PaymentKind, example: PaymentKind.SUBSCRIPTION })
  @IsEnum(PaymentKind)
  kind: PaymentKind;

  // @ValidateIf: the rules below apply only when the callback returns true.
  @ApiPropertyOptional({ enum: PAID_PLANS, description: 'Required when kind = subscription' })
  @ValidateIf((dto: CreateCheckoutDto) => dto.kind === PaymentKind.SUBSCRIPTION)
  @IsIn(PAID_PLANS)
  plan?: PlanTier;

  @ApiPropertyOptional({ enum: BoostTarget, description: 'Required when kind = boost' })
  @ValidateIf((dto: CreateCheckoutDto) => dto.kind === PaymentKind.BOOST)
  @IsEnum(BoostTarget)
  boostTargetType?: BoostTarget;

  @ApiPropertyOptional({ format: 'uuid', description: 'Required when kind = boost' })
  @ValidateIf((dto: CreateCheckoutDto) => dto.kind === PaymentKind.BOOST)
  @IsUUID()
  boostTargetId?: string;
}
