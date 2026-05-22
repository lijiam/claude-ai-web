import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common'
import { PrismaService } from '../common/prisma.service'

@Injectable()
export class OrderService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, productId: string, channel: string) {
    const product = await this.prisma.product.findUnique({ where: { id: productId } })
    if (!product) throw new NotFoundException('product-not-found')
    return this.prisma.order.create({
      data: {
        userId, productId, channel,
        amountCents: product.priceCents,
        status: 'pending',
      },
    })
  }

  async listMine(userId: string) {
    return this.prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { product: { select: { name: true, nameEn: true, code: true } } },
    })
  }

  async getById(orderId: string, userId: string) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } })
    if (!order) throw new NotFoundException('order-not-found')
    if (order.userId !== userId) throw new ForbiddenException()
    return order
  }

  async markPaid(orderId: string, externalRef: string) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } })
    if (!order) throw new NotFoundException('order-not-found')
    if (order.status === 'paid') return order // idempotent
    if (order.status !== 'pending') throw new ForbiddenException('illegal-transition')
    return this.prisma.order.update({
      where: { id: orderId },
      data: { status: 'paid', paidAt: new Date(), externalRef },
    })
  }
}
