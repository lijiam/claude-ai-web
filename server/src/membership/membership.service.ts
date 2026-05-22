import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../common/prisma.service'

@Injectable()
export class MembershipService {
  constructor(private readonly prisma: PrismaService) {}

  async extend(userId: string, days: number, level = 'pro') {
    const user = await this.prisma.user.findUnique({ where: { id: userId } })
    if (!user) throw new NotFoundException('user-not-found')
    const base = user.membershipUntil && user.membershipUntil > new Date() ? user.membershipUntil : new Date()
    const newUntil = new Date(base.getTime() + days * 86400_000)
    return this.prisma.user.update({
      where: { id: userId },
      data: { membershipUntil: newUntil, level },
    })
  }

  async getMine(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } })
    if (!user) throw new NotFoundException()
    return {
      level: user.level,
      membershipUntil: user.membershipUntil,
      banned: user.banned,
    }
  }

  async verifyByEmail(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email } })
    if (!user) return { valid: false as const, reason: 'user-not-found' as const }
    if (user.banned) return { valid: false as const, reason: 'banned' as const }
    if (!user.membershipUntil || user.membershipUntil < new Date()) {
      return { valid: false as const, reason: 'no-active-membership' as const }
    }
    return {
      valid: true as const,
      userId: user.id,
      email: user.email,
      expiresAt: user.membershipUntil,
      level: user.level,
      banned: false,
    }
  }
}
