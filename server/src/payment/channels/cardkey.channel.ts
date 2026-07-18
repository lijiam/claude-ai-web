import { Injectable, BadRequestException } from '@nestjs/common'
import { PaymentChannel, ChargeContext, ChargeResult } from './payment.channel'
import { CardKeyService } from '../../cardkey/cardkey.service'

@Injectable()
export class CardKeyChannel extends PaymentChannel {
  readonly code = 'cardkey'
  constructor(private readonly cards: CardKeyService) { super() }

  async charge(ctx: ChargeContext): Promise<ChargeResult> {
    const codeInput = String(ctx.payload?.cardKeyCode ?? '')
    if (!codeInput) throw new BadRequestException('cardKeyCode-required')
    try {
      const { card, durationDays, level } = await this.cards.redeem(codeInput, ctx.productId, ctx.userId)
      return { status: 'paid', externalRef: `card:${card.id}`, durationDaysGranted: durationDays, levelGranted: level }
    } catch (e) {
      throw new BadRequestException((e as Error).message)
    }
  }
}
