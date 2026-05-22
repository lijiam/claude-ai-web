import { Injectable, Logger } from '@nestjs/common'
import { MailerService, MailMessage } from './mailer.service'

@Injectable()
export class ConsoleMailer extends MailerService {
  private readonly log = new Logger('ConsoleMailer')
  async send(msg: MailMessage): Promise<void> {
    this.log.log(`[mail] to=${msg.to} subject="${msg.subject}"\n${msg.html}`)
  }
}
