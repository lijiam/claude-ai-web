import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Resend } from 'resend'
import { MailerService, MailMessage } from './mailer.service'

@Injectable()
export class ResendMailer extends MailerService {
  private client: Resend
  private from: string
  constructor(config: ConfigService) {
    super()
    this.client = new Resend(config.getOrThrow<string>('RESEND_API_KEY'))
    this.from = config.getOrThrow<string>('MAIL_FROM')
  }
  async send(msg: MailMessage): Promise<void> {
    const { error } = await this.client.emails.send({
      from: this.from,
      to: msg.to,
      subject: msg.subject,
      html: msg.html,
    })
    if (error) throw new Error(`resend failed: ${error.message}`)
  }
}
