import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { authApi } from '../api/auth'
import { useAuth } from '../store/auth'
import { localizeApiError } from '@/lib/api-errors'
import { AuthShell } from '@/components/AuthShell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { Label } from '@/components/ui/label'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
/** 与后端 PASSWORD_POLICY 保持一致（§15 D7）：≥8 位，字母/数字/符号至少各一 */
const PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{8,}$/

type Errors = { email?: string; code?: string; password?: string; confirm?: string }

export function Register() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const setSession = useAuth((s) => s.setSession)
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setInterval(() => setCooldown((s) => s - 1), 1000)
    return () => clearInterval(timer)
  }, [cooldown])

  const clearError = (k: keyof Errors) => () => setErrors((p) => ({ ...p, [k]: undefined }))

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
      await authApi.sendCode(email, 'register')
      toast.success(t('auth.codeSent'))
      setCooldown(60)
    } catch (err) {
      toast.error(localizeApiError(t, err, t('common.failed')))
    } finally {
      setSending(false)
    }
  }

  function validate() {
    const next: Errors = { email: validateEmail() }
    if (code.length !== 6) next.code = t('auth.codeLen')
    if (!PASSWORD_RE.test(password)) next.password = t('auth.passwordPolicy')
    if (confirm !== password) next.confirm = t('auth.confirmMismatch')
    setErrors(next)
    return !next.email && !next.code && !next.password && !next.confirm
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    try {
      const data = await authApi.register(email, password, code)
      setSession(data.accessToken, data.user)
      toast.success(t('auth.registerSuccess'))
      nav('/dashboard')
    } catch (err) {
      toast.error(localizeApiError(t, err, t('common.failed')))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title={t('auth.registerTitle')}
      subtitle={t('auth.registerSub')}
      footer={
        <p className="text-sm text-muted-foreground">
          {t('auth.hasAccount')}{' '}
          <Link to="/login" className="font-medium text-primary hover:underline">
            {t('nav.login')}
          </Link>
        </p>
      }
    >
      <form onSubmit={onSubmit} noValidate className="grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor="reg-email">{t('auth.email')}</Label>
          <Input
            id="reg-email"
            type="email"
            autoComplete="email"
            placeholder={t('auth.emailPlaceholder')}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onFocus={clearError('email')}
            aria-invalid={!!errors.email}
            aria-describedby="reg-email-error"
          />
          {errors.email && (
            <p id="reg-email-error" role="alert" className="text-xs text-destructive">
              {errors.email}
            </p>
          )}
        </div>

        <div className="grid gap-2">
          <Label htmlFor="reg-code">{t('auth.code')}</Label>
          <div className="flex gap-2">
            <Input
              id="reg-code"
              inputMode="numeric"
              maxLength={6}
              autoComplete="one-time-code"
              placeholder={t('auth.codePlaceholder')}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              onFocus={clearError('code')}
              aria-invalid={!!errors.code}
              aria-describedby="reg-code-error"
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
          {errors.code && (
            <p id="reg-code-error" role="alert" className="text-xs text-destructive">
              {errors.code}
            </p>
          )}
        </div>

        <div className="grid gap-2">
          <Label htmlFor="reg-password">{t('auth.password')}</Label>
          <PasswordInput
            id="reg-password"
            autoComplete="new-password"
            placeholder={t('auth.passwordPlaceholder')}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onBlur={() =>
              password && !PASSWORD_RE.test(password) &&
              setErrors((p) => ({ ...p, password: t('auth.passwordPolicy') }))
            }
            onFocus={clearError('password')}
            aria-invalid={!!errors.password}
            aria-describedby="reg-password-hint reg-password-error"
            showLabel={t('auth.showPassword')}
            hideLabel={t('auth.hidePassword')}
          />
          {errors.password ? (
            <p id="reg-password-error" role="alert" className="text-xs text-destructive">
              {errors.password}
            </p>
          ) : (
            <p id="reg-password-hint" className="text-xs text-muted-foreground">
              {t('auth.passwordPolicy')}
            </p>
          )}
        </div>

        <div className="grid gap-2">
          <Label htmlFor="reg-confirm">{t('auth.confirmPassword')}</Label>
          <PasswordInput
            id="reg-confirm"
            autoComplete="new-password"
            placeholder={t('auth.confirmPlaceholder')}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            onBlur={() =>
              confirm && confirm !== password &&
              setErrors((p) => ({ ...p, confirm: t('auth.confirmMismatch') }))
            }
            onFocus={clearError('confirm')}
            aria-invalid={!!errors.confirm}
            aria-describedby="reg-confirm-error"
            showLabel={t('auth.showPassword')}
            hideLabel={t('auth.hidePassword')}
          />
          {errors.confirm && (
            <p id="reg-confirm-error" role="alert" className="text-xs text-destructive">
              {errors.confirm}
            </p>
          )}
        </div>

        <Button type="submit" variant="gradient" block loading={loading} className="mt-1">
          {t('auth.registerBtn')}
        </Button>
      </form>
    </AuthShell>
  )
}
