import { Module } from '@nestjs/common'
import { MembershipService } from './membership.service'
import { MembershipController } from './membership.controller'
import { PublicMembershipController } from './public-membership.controller'

@Module({
  providers: [MembershipService],
  controllers: [MembershipController, PublicMembershipController],
  exports: [MembershipService],
})
export class MembershipModule {}
