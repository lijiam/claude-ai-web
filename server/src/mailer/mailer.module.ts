import { Global, Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { MailerService } from './mailer.service'
import { ConsoleMailer } from './console.mailer'
import { ResendMailer } from './resend.mailer'

@Global()
@Module({
  providers: [
    {
      provide: MailerService,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const provider = config.get<string>('MAILER_PROVIDER') ?? 'console'
        return provider === 'resend' ? new ResendMailer(config) : new ConsoleMailer()
      },
    },
  ],
  exports: [MailerService],
})
export class MailerModule {}
