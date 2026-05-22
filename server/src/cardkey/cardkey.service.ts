import { Injectable } from '@nestjs/common'
import { PrismaService } from '../common/prisma.service'

@Injectable()
export class CardKeyService {
  constructor(private readonly prisma: PrismaService) {}

  async redeem(code: string, productId: string, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const card = await tx.cardKey.findUnique({
        where: { code },
        include: { product: true },
      })
      if (!card) throw new Error('card-not-found')
      if (card.status !== 'unused') throw new Error('card-used-or-void')
      if (card.productId !== productId) throw new Error('card-product-mismatch')
      const updated = await tx.cardKey.update({
        where: { id: card.id },
        data: { status: 'used', redeemedBy: userId, redeemedAt: new Date() },
      })
      return { card: updated, durationDays: card.product.durationDays }
    })
  }
}
