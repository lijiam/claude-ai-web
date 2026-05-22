import { Form, Input, Button, Card, message } from 'antd'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { authApi } from '../api/auth'
import { useAuth } from '../store/auth'

export function Register() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const setSession = useAuth((s) => s.setSession)

  async function onFinish(v: { email: string; password: string }) {
    try {
      const data = await authApi.register(v.email, v.password)
      setSession(data.accessToken, data.user)
      message.success('OK')
      nav('/dashboard')
    } catch (e: any) {
      message.error(e.response?.data?.message ?? 'failed')
    }
  }
  return (
    <Card style={{ maxWidth: 420, margin: '60px auto' }} title={t('nav.register')}>
      <Form layout="vertical" onFinish={onFinish}>
        <Form.Item name="email" label={t('auth.email')} rules={[{ required: true, type: 'email' }]}>
          <Input />
        </Form.Item>
        <Form.Item name="password" label={t('auth.password')} rules={[{ required: true, min: 6 }]}>
          <Input.Password />
        </Form.Item>
        <Button type="primary" htmlType="submit" block>{t('auth.registerBtn')}</Button>
      </Form>
    </Card>
  )
}
