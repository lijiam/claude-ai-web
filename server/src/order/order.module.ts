import { Module, forwardRef } from '@nestjs/common'
import { PaymentModule } from '../payment/payment.module'
import { OrderController } from './order.controller'
import { OrderService } from './order.service'

@Module({
  imports: [forwardRef(() => PaymentModule)],
  controllers: [OrderController],
  providers: [OrderService],
  exports: [OrderService],
})
export class OrderModule {}
