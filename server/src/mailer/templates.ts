/**
 * 邮件模板：全部内联样式 + 表格布局（Outlook/网易/QQ 邮箱等不支持外链样式与现代布局）。
 * 亮色底 + 品牌粉/蓝点缀 —— 深色邮件在 Gmail 深色模式下会被反色，亮色最稳。
 */

const FONT_STACK =
  "-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif"
const MONO_STACK = "'SF Mono',Menlo,Consolas,'Courier New',monospace"

const PURPOSE_LABELS: Record<string, string> = {
  register: '注册',
  login: '登录',
  'reset-password': '重置密码',
}

/** 用户/管理员输入会进入邮件 HTML，必须转义防注入 */
export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function toHtmlText(input: string): string {
  return escapeHtml(input).replace(/\n/g, '<br>')
}

/** 反馈被回复的通知邮件（§15 D9）：引用原反馈 + 官方回复 + 查看链接 */
export function feedbackReplyEmail(originalContent: string, reply: string, linkUrl: string) {
  const year = new Date().getFullYear()
  const subject = '【Claude AI Web】你的反馈已有回复'
  const quoted = originalContent.length > 300 ? `${originalContent.slice(0, 300)}…` : originalContent
  const html = `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">你的反馈已有官方回复，点击查看详情。</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f4f4f8" style="background-color:#f4f4f8;padding:40px 16px;">
  <tr>
    <td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;">
        <tr>
          <td style="padding:0 4px 16px;">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td width="22" height="22" bgcolor="#FF94B4" style="background:linear-gradient(135deg,#FF94B4,#3A29FF);border-radius:6px;font-size:0;line-height:0;">&nbsp;</td>
                <td style="padding-left:10px;font-family:${FONT_STACK};font-size:16px;font-weight:800;letter-spacing:.5px;color:#15151f;">Claude AI Web</td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td bgcolor="#ffffff" style="background-color:#ffffff;border:1px solid #e6e6ef;border-radius:16px;padding:36px 32px;">
            <h1 style="margin:0 0 10px;font-family:${FONT_STACK};font-size:20px;line-height:1.4;color:#15151f;">你的反馈已有回复</h1>
            <p style="margin:0 0 20px;font-family:${FONT_STACK};font-size:14px;line-height:1.7;color:#55555f;">
              我们已处理你提交的问题反馈：
            </p>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px;">
              <tr>
                <td bgcolor="#f7f7fa" style="background-color:#f7f7fa;border-left:3px solid #d9d9e3;border-radius:0 8px 8px 0;padding:12px 16px;">
                  <p style="margin:0;font-family:${FONT_STACK};font-size:13px;line-height:1.7;color:#8a8a96;">${toHtmlText(quoted)}</p>
                </td>
              </tr>
            </table>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td bgcolor="#fff1f6" style="background-color:#fff1f6;border-left:3px solid #d6336c;border-radius:0 8px 8px 0;padding:14px 16px;">
                  <p style="margin:0 0 4px;font-family:${FONT_STACK};font-size:12px;font-weight:700;color:#d6336c;">官方回复</p>
                  <p style="margin:0;font-family:${FONT_STACK};font-size:14px;line-height:1.8;color:#3a3a44;">${toHtmlText(reply)}</p>
                </td>
              </tr>
            </table>
            <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px auto 0;">
              <tr>
                <td align="center" bgcolor="#d6336c" style="background-color:#d6336c;border-radius:999px;">
                  <a href="${linkUrl}" target="_blank" style="display:inline-block;padding:12px 32px;font-family:${FONT_STACK};font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;">查看完整回复</a>
                </td>
              </tr>
            </table>
            <p style="margin:24px 0 0;font-family:${FONT_STACK};font-size:13px;line-height:1.8;color:#8a8a96;">
              如问题仍未解决，欢迎在反馈页继续提交。<br>
              <span style="color:#b0b0ba;">Your feedback has been answered. Visit the link above for details.</span>
            </p>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:20px 8px 0;font-family:${FONT_STACK};font-size:12px;line-height:1.6;color:#9a9aa8;">
            © ${year} Claude AI Web · 系统邮件，请勿直接回复
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>`
  return { subject, html }
}

export function verificationCodeEmail(code: string, purpose: string) {
  const action = PURPOSE_LABELS[purpose] ?? '验证'
  const year = new Date().getFullYear()
  const subject = `【Claude AI Web】${action}验证码 ${code}`
  const html = `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${action}验证码 ${code}，10 分钟内有效。</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f4f4f8" style="background-color:#f4f4f8;padding:40px 16px;">
  <tr>
    <td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;">
        <tr>
          <td style="padding:0 4px 16px;">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td width="22" height="22" bgcolor="#FF94B4" style="background:linear-gradient(135deg,#FF94B4,#3A29FF);border-radius:6px;font-size:0;line-height:0;">&nbsp;</td>
                <td style="padding-left:10px;font-family:${FONT_STACK};font-size:16px;font-weight:800;letter-spacing:.5px;color:#15151f;">Claude AI Web</td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td bgcolor="#ffffff" style="background-color:#ffffff;border:1px solid #e6e6ef;border-radius:16px;padding:36px 32px;">
            <h1 style="margin:0 0 10px;font-family:${FONT_STACK};font-size:20px;line-height:1.4;color:#15151f;">${action}验证码</h1>
            <p style="margin:0 0 24px;font-family:${FONT_STACK};font-size:14px;line-height:1.7;color:#55555f;">
              你正在${action} Claude AI Web，请在页面中输入以下验证码：
            </p>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td align="center" bgcolor="#fff1f6" style="background-color:#fff1f6;border:1px solid #ffd2e2;border-radius:12px;padding:20px 12px;">
                  <span style="font-family:${MONO_STACK};font-size:32px;font-weight:700;letter-spacing:10px;text-indent:10px;color:#d6336c;">${code}</span>
                </td>
              </tr>
            </table>
            <p style="margin:24px 0 0;font-family:${FONT_STACK};font-size:13px;line-height:1.8;color:#8a8a96;">
              验证码 <strong style="color:#55555f;">10 分钟</strong>内有效，请勿告知任何人。<br>
              如非本人操作，请忽略本邮件，你的账号不会有任何变化。<br>
              <span style="color:#b0b0ba;">This code expires in 10 minutes. If you didn't request it, you can safely ignore this email.</span>
            </p>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:20px 8px 0;font-family:${FONT_STACK};font-size:12px;line-height:1.6;color:#9a9aa8;">
            © ${year} Claude AI Web · 系统邮件，请勿直接回复
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>`
  return { subject, html }
}
