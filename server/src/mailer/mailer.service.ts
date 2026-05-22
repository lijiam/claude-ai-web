export interface MailMessage {
  to: string
  subject: string
  html: string
}

export abstract class MailerService {
  abstract send(msg: MailMessage): Promise<void>
}
