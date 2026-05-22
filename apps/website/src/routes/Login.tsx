import { Form, Input, Button, Card, message, Tabs } from 'antd'
import { useNavigate, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { authApi } from '../api/auth'
import { useAuth } from '../store/auth'

export function Login() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const setSession = useAuth((s) => s.setSession)

  async function loginPwd(v: { email: string; password: string }) {
    try {
      const data = await authApi.login(v.email, v.password)
      setSession(data.accessToken, data.user)
      nav('/dashboard')
    } catch (e: any) {
      message.error(e.response?.data?.message ?? 'failed')
    }
  }
  return (
    <Card style={{ maxWidth: 420, margin: '60px auto' }} title={t('nav.login')}>
      <Tabs items={[
        { key: 'pwd', label: t('auth.loginByPwd'), children: (
          <Form layout="vertical" onFinish={loginPwd}>
            <Form.Item name="email" label={t('auth.email')} rules={[{ required: true, type: 'email' }]}><Input /></Form.Item>
            <Form.Item name="password" label={t('auth.password')} rules={[{ required: true }]}><Input.Password /></Form.Item>
            <Button type="primary" htmlType="submit" block>{t('auth.loginBtn')}</Button>
            <div style={{ marginTop: 12, textAlign: 'center' }}>
              <Link to="/register">→ {t('nav.register')}</Link>
            </div>
          </Form>
        )},
        { key: 'code', label: t('auth.loginByCode'), children: <LoginByCode /> },
      ]} />
    </Card>
  )
}

function LoginByCode() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const setSession = useAuth((s) => s.setSession)
  const [form] = Form.useForm()
  async function sendCode() {
    const email = form.getFieldValue('email')
    if (!email) return message.warning('email required')
    await authApi.sendCode(email, 'login')
    message.success('code sent')
  }
  async function onFinish(v: { email: string; code: string }) {
    try {
      const data = await authApi.loginByCode(v.email, v.code)
      setSession(data.accessToken, data.user)
      nav('/dashboard')
    } catch (e: any) {
      message.error(e.response?.data?.message ?? 'failed')
    }
  }
  return (
    <Form layout="vertical" form={form} onFinish={onFinish}>
      <Form.Item name="email" label={t('auth.email')} rules={[{ required: true, type: 'email' }]}><Input /></Form.Item>
      <Form.Item name="code" label={t('auth.code')} rules={[{ required: true, len: 6 }]}>
        <Input addonAfter={<a onClick={sendCode}>{t('auth.sendCode')}</a>} />
      </Form.Item>
      <Button type="primary" htmlType="submit" block>{t('auth.loginBtn')}</Button>
    </Form>
  )
}
