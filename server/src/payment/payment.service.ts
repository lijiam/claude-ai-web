import { Injectable, BadRequestException } from '@nestjs/common'
import { PaymentChannel } from './channels/payment.channel'
import { CardKeyChannel } from './channels/cardkey.channel'
import { OrderService } from '../order/order.service'
import { MembershipService } from '../membership/membership.service'

@Injectable()
export class PaymentService {
  private readonly map = new Map<string, PaymentChannel>()
  constructor(
    cardKey: CardKeyChannel,
    private readonly orders: OrderService,
    private readonly membership: MembershipService,
  ) {
    this.register(cardKey)
  }

  register(ch: PaymentChannel) { this.map.set(ch.code, ch) }

  async pay(orderId: string, userId: string, payload: Record<string, unknown>) {
    const order = await this.orders.getById(orderId, userId)
    if (order.status !== 'pending') throw new BadRequestException('order-not-pending')
    const channel = this.map.get(order.channel)
    if (!channel) throw new BadRequestException('unknown-channel')

    const result = await channel.charge({
      orderId: order.id,
      userId: order.userId,
      amountCents: order.amountCents,
      productId: order.productId,
      payload,
    })

    if (result.status !== 'paid') throw new BadRequestException(result.message ?? 'pay-failed')

    const paidOrder = await this.orders.markPaid(order.id, result.externalRef ?? '')
    if (result.durationDaysGranted) {
      await this.membership.extend(userId, result.durationDaysGranted, result.levelGranted)
    }
    return paidOrder
  }
}
