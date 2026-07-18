import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../common/prisma.service'
import { OrderService } from '../order/order.service'
import { MembershipService } from '../membership/membership.service'

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orders: OrderService,
    private readonly membership: MembershipService,
  ) {}

  async statsOverview() {
    const now = new Date()
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    const [totalUsers, activeMembers, totalOrders, paidAgg, monthAgg, unusedCardKeys] =
      await this.prisma.$transaction([
        this.prisma.user.count(),
        this.prisma.user.count({ where: { banned: false, membershipUntil: { gt: now } } }),
        this.prisma.order.count(),
        this.prisma.order.aggregate({ where: { status: 'paid' }, _count: true, _sum: { amountCents: true } }),
        this.prisma.order.aggregate({
          where: { status: 'paid', paidAt: { gte: monthStart } },
          _sum: { amountCents: true },
        }),
        this.prisma.cardKey.count({ where: { status: 'unused' } }),
      ])
    return {
      totalUsers,
      activeMembers,
      totalOrders,
      paidOrders: paidAgg._count,
      gmvCents: paidAgg._sum.amountCents ?? 0,
      monthGmvCents: monthAgg._sum.amountCents ?? 0,
      unusedCardKeys,
    }
  }

  /** 近 N 天趋势（§15 D10）：GMV / 订单 / 新用户，按 UTC 日期分桶，缺日补零 */
  async statsSeries(days: number) {
    const since = new Date()
    since.setUTCHours(0, 0, 0, 0)
    since.setUTCDate(since.getUTCDate() - (days - 1))

    const orderRows = await this.prisma.$queryRaw<
      Array<{ d: string; gmv: bigint | null; orders: bigint }>
    >`
      SELECT DATE_FORMAT(paidAt, '%Y-%m-%d') AS d,
             SUM(amountCents) AS gmv,
             COUNT(*) AS orders
      FROM \`Order\`
      WHERE status = 'paid' AND paidAt >= ${since}
      GROUP BY d
    `
    const userRows = await this.prisma.$queryRaw<Array<{ d: string; users: bigint }>>`
      SELECT DATE_FORMAT(createdAt, '%Y-%m-%d') AS d, COUNT(*) AS users
      FROM \`User\`
      WHERE createdAt >= ${since}
      GROUP BY d
    `
    const orderMap = new Map(orderRows.map((r) => [r.d, r]))
    const userMap = new Map(userRows.map((r) => [r.d, r]))
    return Array.from({ length: days }, (_, i) => {
      const day = new Date(since)
      day.setUTCDate(since.getUTCDate() + i)
      const date = day.toISOString().slice(0, 10)
      return {
        date,
        gmvCents: Number(orderMap.get(date)?.gmv ?? 0),
        orders: Number(orderMap.get(date)?.orders ?? 0),
        newUsers: Number(userMap.get(date)?.users ?? 0),
      }
    })
  }

  /** 人工补单：与支付通道同一条路径 —— markPaid 之后 extend 会员（含档位） */
  async markPaidManually(orderId: string, adminEmail: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { product: { select: { durationDays: true, level: true } } },
    })
    if (!order) throw new NotFoundException('order-not-found')
    if (order.status !== 'pending') throw new ForbiddenException('only-pending-can-mark-paid')
    const paid = await this.orders.markPaid(orderId, `admin:${adminEmail}`)
    await this.membership.extend(order.userId, order.product.durationDays, order.product.level)
    return paid
  }
}
