import { Injectable } from '@nestjs/common'
import { PrismaService } from '../common/prisma.service'

@Injectable()
export class CardKeyService {
  constructor(private readonly prisma: PrismaService) {}

  async redeem(code: string, productId: string, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const claim = await tx.cardKey.updateMany({
        where: { code, status: 'unused', productId },
        data: { status: 'used', redeemedBy: userId, redeemedAt: new Date() },
      })
      if (claim.count === 0) {
        const card = await tx.cardKey.findUnique({ where: { code } })
        if (!card) throw new Error('card-not-found')
        if (card.status !== 'unused') throw new Error('card-used-or-void')
        throw new Error('card-product-mismatch')
      }
      const card = await tx.cardKey.findUnique({
        where: { code },
        include: { product: true },
      })
      return { card: card!, durationDays: card!.product.durationDays }
    })
  }
}
