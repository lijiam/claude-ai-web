import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { authApi } from '../api/auth'
import { localizeApiError } from '@/lib/api-errors'
import { useAuth } from '../store/auth'
import { AuthShell } from '@/components/AuthShell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} role="alert" className="text-xs text-destructive">
      {message}
    </p>
  )
}

export function Login() {
  const { t } = useTranslation()
  return (
    <AuthShell
      title={t('auth.loginTitle')}
      subtitle={t('auth.loginSub')}
      footer={
        <p className="text-sm text-muted-foreground">
          {t('auth.noAccount')}{' '}
          <Link to="/register" className="font-medium text-primary hover:underline">
            {t('nav.register')}
          </Link>
        </p>
      }
    >
      <Tabs defaultValue="pwd">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="pwd">{t('auth.loginByPwd')}</TabsTrigger>
          <TabsTrigger value="code">{t('auth.loginByCode')}</TabsTrigger>
        </TabsList>
        <TabsContent value="pwd">
          <PasswordLoginForm />
        </TabsContent>
        <TabsContent value="code">
          <CodeLoginForm />
        </TabsContent>
      </Tabs>
    </AuthShell>
  )
}

function PasswordLoginForm() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const setSession = useAuth((s) => s.setSession)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})
  const [loading, setLoading] = useState(false)

  function validate() {
    const next: typeof errors = {}
    if (!email) next.email = t('auth.emailRequired')
    else if (!EMAIL_RE.test(email)) next.email = t('auth.emailInvalid')
    if (!password) next.password = t('auth.passwordMin')
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    try {
      const data = await authApi.login(email, password)
      setSession(data.accessToken, data.user)
      nav('/dashboard')
    } catch (err) {
      toast.error(localizeApiError(t, err, t('common.failed')))
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="login-email">{t('auth.email')}</Label>
        <Input
          id="login-email"
          type="email"
          autoComplete="email"
          placeholder={t('auth.emailPlaceholder')}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onBlur={() => email && !EMAIL_RE.test(email) && setErrors((p) => ({ ...p, email: t('auth.emailInvalid') }))}
          onFocus={() => setErrors((p) => ({ ...p, email: undefined }))}
          aria-invalid={!!errors.email}
          aria-describedby="login-email-error"
        />
        <FieldError id="login-email-error" message={errors.email} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="login-password">{t('auth.password')}</Label>
        <PasswordInput
          id="login-password"
          autoComplete="current-password"
          placeholder={t('auth.passwordPlaceholder')}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onFocus={() => setErrors((p) => ({ ...p, password: undefined }))}
          aria-invalid={!!errors.password}
          aria-describedby="login-password-error"
          showLabel={t('auth.showPassword')}
          hideLabel={t('auth.hidePassword')}
        />
        <FieldError id="login-password-error" message={errors.password} />
      </div>
      <Button type="submit" variant="gradient" block loading={loading} className="mt-1">
        {t('auth.loginBtn')}
      </Button>
    </form>
  )
}

function CodeLoginForm() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const setSession = useAuth((s) => s.setSession)
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [errors, setErrors] = useState<{ email?: string; code?: string }>({})
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setInterval(() => setCooldown((s) => s - 1), 1000)
    return () => clearInterval(timer)
  }, [cooldown])

  function validateEmail() {
    if (!email) return t('auth.emailRequired')
    if (!EMAIL_RE.test(email)) return t('auth.emailInvalid')
    return undefined
  }

  async function sendCode() {
    const emailError = validateEmail()
    if (emailError) return setErrors((p) => ({ ...p, email: emailError }))
    setSending(true)
    try {
      await authApi.sendCode(email, 'login')
      toast.success(t('auth.codeSent'))
      setCooldown(60)
    } catch (err) {
      toast.error(localizeApiError(t, err, t('common.failed')))
    } finally {
      setSending(false)
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    const next: typeof errors = { email: validateEmail() }
    if (code.length !== 6) next.code = t('auth.codeLen')
    setErrors(next)
    if (next.email || next.code) return
    setLoading(true)
    try {
      const data = await authApi.loginByCode(email, code)
      setSession(data.accessToken, data.user)
      nav('/dashboard')
    } catch (err) {
      toast.error(localizeApiError(t, err, t('common.failed')))
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="code-email">{t('auth.email')}</Label>
        <Input
          id="code-email"
          type="email"
          autoComplete="email"
          placeholder={t('auth.emailPlaceholder')}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onFocus={() => setErrors((p) => ({ ...p, email: undefined }))}
          aria-invalid={!!errors.email}
          aria-describedby="code-email-error"
        />
        <FieldError id="code-email-error" message={errors.email} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="code-code">{t('auth.code')}</Label>
        <div className="flex gap-2">
          <Input
            id="code-code"
            inputMode="numeric"
            maxLength={6}
            autoComplete="one-time-code"
            placeholder={t('auth.codePlaceholder')}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            onFocus={() => setErrors((p) => ({ ...p, code: undefined }))}
            aria-invalid={!!errors.code}
            aria-describedby="code-code-error"
            className="flex-1 tracking-widest"
          />
          <Button
            type="button"
            variant="secondary"
            className="h-11 shrink-0 rounded-xl px-4"
            disabled={cooldown > 0}
            loading={sending}
            onClick={sendCode}
          >
            {cooldown > 0 ? t('auth.sendCodeRetry', { s: cooldown }) : t('auth.sendCode')}
          </Button>
        </div>
        <FieldError id="code-code-error" message={errors.code} />
      </div>
      <Button type="submit" variant="gradient" block loading={loading} className="mt-1">
        {t('auth.loginBtn')}
      </Button>
    </form>
  )
}
