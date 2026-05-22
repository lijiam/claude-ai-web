import { ConsoleMailer } from '../src/mailer/console.mailer'

describe('ConsoleMailer', () => {
  it('does not throw', async () => {
    const m = new ConsoleMailer()
    await expect(m.send({ to: 'x@x.com', subject: 's', html: '<b>hi</b>' })).resolves.toBeUndefined()
  })
})
