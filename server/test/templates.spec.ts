import { escapeHtml, feedbackReplyEmail, verificationCodeEmail } from '../src/mailer/templates'

describe('mailer templates', () => {
  it('escapes html in user-supplied content', () => {
    expect(escapeHtml(`<img src=x onerror=alert('1')>&"`)).toBe(
      '&lt;img src=x onerror=alert(&#39;1&#39;)&gt;&amp;&quot;',
    )
  })

  it('renders verification code email with code and purpose label', () => {
    const { subject, html } = verificationCodeEmail('123456', 'register')
    expect(subject).toBe('【Claude AI Web】注册验证码 123456')
    expect(html).toContain('123456')
    expect(html).toContain('注册验证码')
    expect(html).toContain('10 分钟')
  })

  it('renders feedback reply email with escaped quote, reply and link', () => {
    const { subject, html } = feedbackReplyEmail(
      '登录报错 <script>alert(1)</script>',
      '已修复，请重试\n感谢反馈',
      'http://localhost:5173/feedback',
    )
    expect(subject).toBe('【Claude AI Web】你的反馈已有回复')
    expect(html).not.toContain('<script>')
    expect(html).toContain('&lt;script&gt;')
    expect(html).toContain('已修复，请重试<br>感谢反馈')
    expect(html).toContain('href="http://localhost:5173/feedback"')
  })

  it('truncates long original content to 300 chars in the quote', () => {
    const long = 'x'.repeat(400)
    const { html } = feedbackReplyEmail(long, 'ok!', 'http://localhost:5173/feedback')
    expect(html).toContain('x'.repeat(300) + '…')
    expect(html).not.toContain('x'.repeat(301))
  })
})
