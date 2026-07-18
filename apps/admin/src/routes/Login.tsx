import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { http } from '../api/http'
import { GlowBackdrop } from '@/components/GlowBackdrop'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PasswordInput } from '@/components/ui/password-input'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function Login() {
  const nav = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})
  const [loading, setLoading] = useState(false)

  function validate() {
    const next: typeof errors = {}
    if (!email) next.email = '请输入邮箱'
    else if (!EMAIL_RE.test(email)) next.email = '邮箱格式不正确'
    if (!password) next.password = '请输入密码'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    try {
      const { data } = await http.post('/auth/login', { email, password })
      localStorage.setItem('adminAccessToken', data.accessToken)
      nav('/', { replace: true })
    } catch (err) {
      const msg = (err as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message
      toast.error(Array.isArray(msg) ? msg.join('；') : msg || '登录失败，请稍后再试')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative flex min-h-dvh items-center justify-center px-4 py-16">
      <GlowBackdrop />
      <Card className="relative w-full max-w-[400px]">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex items-center gap-2.5">
            <span
              aria-hidden
              className="size-5 rounded-md bg-gradient-to-br from-brand-pink to-brand-blue shadow-[0_4px_16px_rgba(255,148,180,0.4)]"
            />
            <span className="font-display text-sm font-extrabold tracking-wide">Claude AI Web</span>
          </div>
          <CardTitle className="font-display text-2xl font-bold">管理后台</CardTitle>
          <CardDescription>使用管理员账号登录</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} noValidate className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="admin-email">邮箱</Label>
              <Input
                id="admin-email"
                type="email"
                autoComplete="email"
                placeholder="admin@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onFocus={() => setErrors((p) => ({ ...p, email: undefined }))}
                aria-invalid={!!errors.email}
                aria-describedby="admin-email-error"
              />
              {errors.email && (
                <p id="admin-email-error" role="alert" className="text-xs text-destructive">
                  {errors.email}
                </p>
              )}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="admin-password">密码</Label>
              <PasswordInput
                id="admin-password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onFocus={() => setErrors((p) => ({ ...p, password: undefined }))}
                aria-invalid={!!errors.password}
                aria-describedby="admin-password-error"
                showLabel="显示密码"
                hideLabel="隐藏密码"
              />
              {errors.password && (
                <p id="admin-password-error" role="alert" className="text-xs text-destructive">
                  {errors.password}
                </p>
              )}
            </div>
            <Button type="submit" variant="gradient" block loading={loading} className="mt-1">
              登录
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
