import { Form, Input, Button, Card, message } from 'antd'
import { useNavigate } from 'react-router-dom'
import { http } from '../api/http'

export function Login() {
  const nav = useNavigate()
  async function onFinish(v: { email: string; password: string }) {
    try {
      const { data } = await http.post('/auth/login', v)
      localStorage.setItem('adminAccessToken', data.accessToken)
      nav('/')
    } catch (e: any) {
      message.error(e.response?.data?.message ?? 'failed')
    }
  }
  return (
    <Card style={{ maxWidth: 420, margin: '60px auto' }} title="Admin Login">
      <Form layout="vertical" onFinish={onFinish}>
        <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email' }]}><Input /></Form.Item>
        <Form.Item name="password" label="Password" rules={[{ required: true }]}><Input.Password /></Form.Item>
        <Button type="primary" htmlType="submit" block>Login</Button>
      </Form>
    </Card>
  )
}
