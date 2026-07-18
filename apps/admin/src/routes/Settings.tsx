import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { ShieldCheck, UserRound } from 'lucide-react'
import { adminApi, fmtDate, Me } from '../api/admin'
import { getApiErrorMessage } from '../api/http'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { PasswordInput } from '@/components/ui/password-input'
import { Skeleton } from '@/components/ui/skeleton'

/** 与后端 PASSWORD_POLICY 一致（§15 D7） */
const PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{8,}$/
const POLICY_TEXT = '至少 8 位，且字母、数字、符号至少各一个'

export function SettingsPage() {
  const [me, setMe] = useState<Me | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    adminApi
      .me()
      .then(setMe)
      .catch((err) => toast.error(getApiErrorMessage(err, '加载失败')))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="grid max-w-2xl content-start gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base text-muted-foreground">账号信息</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-4">
              <Skeleton className="size-12 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-4 w-32" />
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-4">
              <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <UserRound className="size-6" aria-hidden />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium">{me?.email}</span>
                  <Badge>
                    <ShieldCheck aria-hidden />
                    管理员
                  </Badge>
                </div>
                <p className="mt-1 text-sm text-muted-foreground tabular-nums">
                  注册于 {me ? fmtDate(me.createdAt) : '—'}
                </p>
              </div>
            </div>
          )}
          <p className="mt-4 text-xs text-muted-foreground">
            管理员身份由服务端 <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono">ADMIN_EMAILS</code>
            白名单决定；增删管理员请修改服务端环境变量后重启。
          </p>
        </CardContent>
      </Card>

      <ChangePasswordCard />
    </div>
  )
}

function ChangePasswordCard() {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<{ current?: string; next?: string; confirm?: string }>({})
  const [saving, setSaving] = useState(false)

  const clearError = (k: 'current' | 'next' | 'confirm') => () =>
    setErrors((p) => ({ ...p, [k]: undefined }))

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    const nextErrors: typeof errors = {}
    if (!current) nextErrors.current = '请输入当前密码'
    if (!PASSWORD_RE.test(next)) nextErrors.next = POLICY_TEXT
    if (confirm !== next) nextErrors.confirm = '两次输入的新密码不一致'
    setErrors(nextErrors)
    if (nextErrors.current || nextErrors.next || nextErrors.confirm) return
    setSaving(true)
    try {
      await adminApi.changePassword(current, next)
      toast.success('密码已修改，下次登录请使用新密码')
      setCurrent('')
      setNext('')
      setConfirm('')
    } catch (err) {
      toast.error(getApiErrorMessage(err, '修改失败'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base text-muted-foreground">修改密码</CardTitle>
        <CardDescription>{POLICY_TEXT}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} noValidate className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="pw-current">当前密码</Label>
            <PasswordInput
              id="pw-current"
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              onFocus={clearError('current')}
              aria-invalid={!!errors.current}
              showLabel="显示密码"
              hideLabel="隐藏密码"
            />
            {errors.current && (
              <p role="alert" className="text-xs text-destructive">{errors.current}</p>
            )}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="pw-next">新密码</Label>
              <PasswordInput
                id="pw-next"
                autoComplete="new-password"
                value={next}
                onChange={(e) => setNext(e.target.value)}
                onFocus={clearError('next')}
                aria-invalid={!!errors.next}
                showLabel="显示密码"
                hideLabel="隐藏密码"
              />
              {errors.next && (
                <p role="alert" className="text-xs text-destructive">{errors.next}</p>
              )}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="pw-confirm">确认新密码</Label>
              <PasswordInput
                id="pw-confirm"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                onFocus={clearError('confirm')}
                aria-invalid={!!errors.confirm}
                showLabel="显示密码"
                hideLabel="隐藏密码"
              />
              {errors.confirm && (
                <p role="alert" className="text-xs text-destructive">{errors.confirm}</p>
              )}
            </div>
          </div>
          <Button type="submit" variant="gradient" loading={saving} className="justify-self-end">
            保存新密码
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
