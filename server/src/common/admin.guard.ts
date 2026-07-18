import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

/**
 * 白名单式管理员校验（设计文档 §15 D5）：JWT 里的 email ∈ ADMIN_EMAILS（逗号分隔）。
 * 必须与 JwtAuthGuard 组合使用：@UseGuards(JwtAuthGuard, AdminGuard)。
 */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest()
    const email: string | undefined = req.user?.email
    const allowed = (this.config.get<string>('ADMIN_EMAILS') ?? '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
    if (!email || !allowed.includes(email.toLowerCase())) {
      throw new ForbiddenException('not-admin')
    }
    return true
  }
}
