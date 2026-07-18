import { Module } from '@nestjs/common'
import { AdminController } from './admin.controller'
import { AdminService } from './admin.service'
import { UserModule } from '../user/user.module'
import { OrderModule } from '../order/order.module'
import { ProductModule } from '../product/product.module'
import { CardKeyModule } from '../cardkey/cardkey.module'
import { MembershipModule } from '../membership/membership.module'
import { FeedbackModule } from '../feedback/feedback.module'

@Module({
  imports: [UserModule, OrderModule, ProductModule, CardKeyModule, MembershipModule, FeedbackModule],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
