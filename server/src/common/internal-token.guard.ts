import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

@Injectable()
export class InternalTokenGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}
  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest()
    const expected = this.config.getOrThrow<string>('INTERNAL_API_TOKEN')
    if (req.headers['x-internal-token'] !== expected) throw new UnauthorizedException()
    return true
  }
}
