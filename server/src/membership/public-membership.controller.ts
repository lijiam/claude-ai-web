import { Controller, Get, Query, UseGuards } from '@nestjs/common'
import { InternalTokenGuard } from '../common/internal-token.guard'
import { MembershipService } from './membership.service'

@Controller('membership')
@UseGuards(InternalTokenGuard)
export class PublicMembershipController {
  constructor(private readonly ms: MembershipService) {}
  @Get('verify')
  verify(@Query('email') email: string) {
    return this.ms.verifyByEmail(email)
  }
}
