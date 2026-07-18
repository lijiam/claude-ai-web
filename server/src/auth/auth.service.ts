import { Injectable, BadRequestException, ConflictException, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import * as argon2 from 'argon2'
import { PrismaService } from '../common/prisma.service'
import { RedisService } from '../common/redis.service'
import { MailerService } from '../mailer/mailer.service'
import { verificationCodeEmail } from '../mailer/templates'

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly jwt: JwtService,
    private readonly mailer: MailerService,
  ) {}

  /** 注册需携带 purpose=register 的邮箱验证码（设计文档 §15 D7） */
  async register(email: string, password: string, code: string) {
    const existing = await this.prisma.user.findUnique({ where: { email } })
    if (existing) throw new ConflictException('email-taken')
    const row = await this.prisma.emailCode.findFirst({
      where: { email, code, purpose: 'register', consumed: false, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    })
    if (!row) throw new UnauthorizedException('invalid-code')
    await this.prisma.emailCode.update({ where: { id: row.id }, data: { consumed: true } })
    const passwordHash = await argon2.hash(password)
    const user = await this.prisma.user.create({ data: { email, passwordHash } })
    return this.issueTokens(user.id, user.email)
  }

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email } })
    if (!user || !user.passwordHash) throw new UnauthorizedException('invalid-credentials')
    if (user.banned) throw new UnauthorizedException('banned')
    const ok = await argon2.verify(user.passwordHash, password)
    if (!ok) throw new UnauthorizedException('invalid-credentials')
    return this.issueTokens(user.id, user.email)
  }

  async sendEmailCode(email: string, purpose: string) {
    // 注册验证码：已注册邮箱直接报错，避免无效发送（§15 D7）
    if (purpose === 'register') {
      const existing = await this.prisma.user.findUnique({ where: { email } })
      if (existing) throw new ConflictException('email-taken')
    }
    // 同邮箱同用途 60s 发送冷却（Redis SET NX）
    const cooldownKey = `emailcode:cooldown:${purpose}:${email}`
    const acquired = await this.redis.set(cooldownKey, '1', 'EX', 60, 'NX')
    if (!acquired) throw new BadRequestException('code-too-frequent')

    const code = Math.floor(100000 + Math.random() * 900000).toString()
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000)
    await this.prisma.emailCode.create({ data: { email, code, purpose, expiresAt } })
    const { subject, html } = verificationCodeEmail(code, purpose)
    await this.mailer.send({ to: email, subject, html })
    return { ok: true }
  }

  async loginByCode(email: string, code: string) {
    const row = await this.prisma.emailCode.findFirst({
      where: { email, code, purpose: 'login', consumed: false, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    })
    if (!row) throw new UnauthorizedException('invalid-code')
    await this.prisma.emailCode.update({ where: { id: row.id }, data: { consumed: true } })
    let user = await this.prisma.user.findUnique({ where: { email } })
    if (!user) user = await this.prisma.user.create({ data: { email } })
    if (user.banned) throw new UnauthorizedException('banned')
    return this.issueTokens(user.id, user.email)
  }

  async issueTokens(userId: string, email: string) {
    const accessToken = await this.jwt.signAsync({ sub: userId, email })
    return { accessToken, user: { id: userId, email } }
  }
}
