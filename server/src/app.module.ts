import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { PrismaModule } from './common/prisma.module'
import { RedisModule } from './common/redis.module'
import { MailerModule } from './mailer/mailer.module'
import { AppController } from './app.controller'

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule, RedisModule, MailerModule],
  controllers: [AppController],
})
export class AppModule {}
