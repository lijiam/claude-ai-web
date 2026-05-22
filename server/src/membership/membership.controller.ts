import { Controller, Get, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../common/jwt-auth.guard'
import { CurrentUser } from '../common/current-user.decorator'
import { MembershipService } from './membership.service'

@Controller('me/membership')
@UseGuards(JwtAuthGuard)
export class MembershipController {
  constructor(private readonly ms: MembershipService) {}
  @Get() mine(@CurrentUser() u: { id: string }) { return this.ms.getMine(u.id) }
}
