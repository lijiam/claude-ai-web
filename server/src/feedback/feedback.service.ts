import { Injectable, Logger, NotFoundException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../common/prisma.service'
import { MailerService } from '../mailer/mailer.service'
import { feedbackReplyEmail } from '../mailer/templates'

@Injectable()
export class FeedbackService {
  private readonly logger = new Logger(FeedbackService.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailer: MailerService,
    private readonly config: ConfigService,
  ) {}

  create(userId: string, content: string, contact?: string) {
    return this.prisma.feedback.create({ data: { userId, content, contact } })
  }

  listMine(userId: string) {
    return this.prisma.feedback.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    })
  }

  async adminList(params: { status?: string; page: number; pageSize: number }) {
    const where = params.status ? { status: params.status } : {}
    const [items, total] = await this.prisma.$transaction([
      this.prisma.feedback.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
        include: { user: { select: { email: true } } },
      }),
      this.prisma.feedback.count({ where }),
    ])
    return { items, total, page: params.page, pageSize: params.pageSize }
  }

  /**
   * 单条回复制（§15 D9）：回复即标记 resolved；再次回复覆盖旧回复。
   * 回复落库后同步邮件通知用户 —— best-effort：发信失败只记日志，不影响回复结果。
   */
  async reply(id: string, reply: string) {
    const feedback = await this.prisma.feedback.findUnique({
      where: { id },
      include: { user: { select: { email: true } } },
    })
    if (!feedback) throw new NotFoundException('feedback-not-found')
    const updated = await this.prisma.feedback.update({
      where: { id },
      data: { reply, status: 'resolved', repliedAt: new Date() },
    })

    const baseUrl = (this.config.get<string>('APP_BASE_URL') ?? '').replace(/\/$/, '')
    const { subject, html } = feedbackReplyEmail(feedback.content, reply, `${baseUrl}/feedback`)
    try {
      await this.mailer.send({ to: feedback.user.email, subject, html })
    } catch (err) {
      this.logger.warn(`feedback reply mail failed: ${feedback.user.email} - ${(err as Error).message}`)
    }
    return updated
  }
}
