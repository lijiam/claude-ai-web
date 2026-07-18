import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { PrismaModule } from './common/prisma.module'
import { RedisModule } from './common/redis.module'
import { MailerModule } from './mailer/mailer.module'
import { AuthModule } from './auth/auth.module'
import { UserModule } from './user/user.module'
import { ProductModule } from './product/product.module'
import { OrderModule } from './order/order.module'
import { CardKeyModule } from './cardkey/cardkey.module'
import { PaymentModule } from './payment/payment.module'
import { MembershipModule } from './membership/membership.module'
import { FeedbackModule } from './feedback/feedback.module'
import { AdminModule } from './admin/admin.module'
import { AppController } from './app.controller'

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    RedisModule,
    MailerModule,
    AuthModule,
    UserModule,
    ProductModule,
    OrderModule,
    CardKeyModule,
    PaymentModule,
    MembershipModule,
    FeedbackModule,
    AdminModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
