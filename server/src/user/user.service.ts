import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common'
import * as argon2 from 'argon2'
import { PrismaService } from '../common/prisma.service'

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true, email: true, level: true,
        membershipUntil: true, banned: true, createdAt: true,
      },
    })
    if (!user) throw new NotFoundException()
    return user
  }

  /** 修改密码（§15 D10）：有密码的账号需先验证当前密码；验证码登录创建的无密码账号可直接设置 */
  async changePassword(id: string, currentPassword: string | undefined, newPassword: string) {
    const user = await this.prisma.user.findUnique({ where: { id } })
    if (!user) throw new NotFoundException('user-not-found')
    if (user.passwordHash) {
      if (!currentPassword) throw new UnauthorizedException('current-password-required')
      const ok = await argon2.verify(user.passwordHash, currentPassword)
      if (!ok) throw new UnauthorizedException('wrong-current-password')
    }
    const passwordHash = await argon2.hash(newPassword)
    await this.prisma.user.update({ where: { id }, data: { passwordHash } })
    return { ok: true }
  }

  async adminList(params: { query?: string; page: number; pageSize: number }) {
    const where = params.query ? { email: { contains: params.query } } : {}
    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
        select: {
          id: true, email: true, level: true,
          membershipUntil: true, banned: true, createdAt: true,
          _count: { select: { orders: true } },
        },
      }),
      this.prisma.user.count({ where }),
    ])
    return { items, total, page: params.page, pageSize: params.pageSize }
  }

  async setBanned(id: string, banned: boolean) {
    const user = await this.prisma.user.findUnique({ where: { id } })
    if (!user) throw new NotFoundException('user-not-found')
    return this.prisma.user.update({
      where: { id },
      data: { banned },
      select: { id: true, email: true, banned: true },
    })
  }
}
