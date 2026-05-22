import { Module, forwardRef } from '@nestjs/common'
import { PaymentService } from './payment.service'
import { CardKeyChannel } from './channels/cardkey.channel'
import { CardKeyModule } from '../cardkey/cardkey.module'
import { OrderModule } from '../order/order.module'
import { MembershipModule } from '../membership/membership.module'

@Module({
  imports: [CardKeyModule, forwardRef(() => OrderModule), MembershipModule],
  providers: [PaymentService, CardKeyChannel],
  exports: [PaymentService],
})
export class PaymentModule {}
