import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { PrismaService } from '../common/prisma.service'

/** 封号按日退款（设计文档 §15 D3）：退款 = floor(金额 × 剩余天数 / 套餐天数 × 0.9) */
export function computeRefundCents(amountCents: number, durationDays: number, paidAt: Date, now = new Date()) {
  const usedDays = Math.ceil((now.getTime() - paidAt.getTime()) / 86_400_000)
  const remainingDays = Math.max(0, durationDays - Math.max(usedDays, 1))
  const refundCents = Math.floor((amountCents * remainingDays * 0.9) / durationDays)
  return { refundCents, remainingDays }
}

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

  async adminList(params: { status?: string; page: number; pageSize: number }) {
    const where = params.status ? { status: params.status } : {}
    const [items, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
        include: {
          user: { select: { email: true } },
          product: { select: { name: true, code: true, durationDays: true } },
        },
      }),
      this.prisma.order.count({ where }),
    ])
    return { items, total, page: params.page, pageSize: params.pageSize }
  }

  /** 封号退款（§15 D3）：仅 paid 可退；记账动作，明细写入 metadata.refund */
  async refund(orderId: string, reason?: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { product: { select: { durationDays: true } } },
    })
    if (!order) throw new NotFoundException('order-not-found')
    if (order.status !== 'paid') throw new ForbiddenException('only-paid-can-refund')
    const paidAt = order.paidAt ?? order.createdAt
    const { refundCents, remainingDays } = computeRefundCents(
      order.amountCents,
      order.product.durationDays,
      paidAt,
    )
    const metadata = {
      ...((order.metadata as Prisma.JsonObject | null) ?? {}),
      refund: {
        refundCents,
        remainingDays,
        feePct: 10,
        reason: reason ?? null,
        at: new Date().toISOString(),
      },
    }
    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: { status: 'refunded', metadata },
    })
    return { order: updated, refundCents, remainingDays }
  }
}
