import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { CalendarDays, Crown, MessageSquareText, PackageOpen, ReceiptText } from 'lucide-react'
import { membershipApi, Membership } from '../api/membership'
import { orderApi, Order } from '../api/order'
import { getApiErrorMessage } from '../api/http'
import { useAuth } from '../store/auth'
import { levelLabel } from '@/lib/levels'
import { Badge, type BadgeProps } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

const STATUS_VARIANT: Record<string, BadgeProps['variant']> = {
  paid: 'success',
  pending: 'warning',
  closed: 'secondary',
  refunded: 'destructive',
}

export function Dashboard() {
  const { t, i18n } = useTranslation()
  const user = useAuth((s) => s.user)
  const [membership, setMembership] = useState<Membership | null>(null)
  const [orders, setOrders] = useState<Order[]>([])
  const [loadingMembership, setLoadingMembership] = useState(true)
  const [loadingOrders, setLoadingOrders] = useState(true)

  useEffect(() => {
    membershipApi
      .mine()
      .then(setMembership)
      .catch((err) => toast.error(getApiErrorMessage(err, t('common.failed'))))
      .finally(() => setLoadingMembership(false))
    orderApi
      .listMine()
      .then(setOrders)
      .catch((err) => toast.error(getApiErrorMessage(err, t('common.failed'))))
      .finally(() => setLoadingOrders(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const locale = i18n.language === 'zh' ? 'zh-CN' : 'en-US'
  const fmtAmount = (cents: number) => `¥${(cents / 100).toFixed(2)}`
  const fmtDate = (v: string) => new Date(v).toLocaleString(locale)

  const until = membership?.membershipUntil ? new Date(membership.membershipUntil) : null
  const active = !!until && until.getTime() > Date.now()
  const daysLeft = until ? Math.max(0, Math.ceil((until.getTime() - Date.now()) / 86_400_000)) : 0

  const statusLabel = (s: string) => {
    const map: Record<string, string> = {
      paid: t('dashboard.statusPaid'),
      pending: t('dashboard.statusPending'),
      closed: t('dashboard.statusClosed'),
      refunded: t('dashboard.statusRefunded'),
    }
    return map[s] ?? s
  }
  const channelLabel = (c: string) => (c === 'cardkey' ? t('dashboard.channelCardkey') : c)

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-12">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold">{t('dashboard.title')}</h1>
        <div className="flex items-center gap-3">
          {user?.email && <span className="text-sm text-muted-foreground">{user.email}</span>}
          <Button asChild variant="outline" size="sm">
            <Link to="/feedback">
              <MessageSquareText aria-hidden />
              {t('feedback.entry')}
            </Link>
          </Button>
        </div>
      </div>

      {/* Membership */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-base text-muted-foreground">{t('dashboard.membership')}</CardTitle>
        </CardHeader>
        <CardContent>
          {loadingMembership ? (
            <div className="flex items-center gap-4">
              <Skeleton className="size-12 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-4 w-64" />
              </div>
            </div>
          ) : until ? (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Crown className="size-6" aria-hidden />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display text-lg font-bold">{levelLabel(membership!.level)}</span>
                    {active ? (
                      <Badge variant="success">{t('dashboard.daysLeft', { n: daysLeft })}</Badge>
                    ) : (
                      <Badge variant="warning">{t('dashboard.expired')}</Badge>
                    )}
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                    <CalendarDays className="size-3.5" aria-hidden />
                    {t('dashboard.validUntil')}
                    {until.toLocaleDateString(locale)}
                  </p>
                </div>
              </div>
              <Button asChild variant={active ? 'outline' : 'gradient'} size="sm">
                <Link to="/pricing">{t('dashboard.renew')}</Link>
              </Button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <div className="flex size-12 items-center justify-center rounded-xl bg-white/5 text-muted-foreground">
                <PackageOpen className="size-6" aria-hidden />
              </div>
              <div>
                <p className="font-medium">{t('dashboard.noMembership')}</p>
                <p className="mt-1 text-sm text-muted-foreground">{t('dashboard.noMembershipDesc')}</p>
              </div>
              <Button asChild variant="gradient" size="sm" className="mt-1">
                <Link to="/pricing">{t('dashboard.getPlan')}</Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Orders */}
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="text-base text-muted-foreground">{t('dashboard.orders')}</CardTitle>
          {!loadingOrders && orders.length > 0 && <Badge variant="secondary">{orders.length}</Badge>}
        </CardHeader>
        <CardContent>
          {loadingOrders ? (
            <div className="space-y-3">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          ) : orders.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <div className="flex size-12 items-center justify-center rounded-xl bg-white/5 text-muted-foreground">
                <ReceiptText className="size-6" aria-hidden />
              </div>
              <div>
                <p className="font-medium">{t('dashboard.ordersEmpty')}</p>
                <p className="mt-1 text-sm text-muted-foreground">{t('dashboard.ordersEmptyDesc')}</p>
              </div>
              <Button asChild variant="outline" size="sm" className="mt-1">
                <Link to="/pricing">{t('dashboard.browsePlans')}</Link>
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('dashboard.colOrder')}</TableHead>
                  <TableHead>{t('dashboard.colAmount')}</TableHead>
                  <TableHead>{t('dashboard.colChannel')}</TableHead>
                  <TableHead>{t('dashboard.colStatus')}</TableHead>
                  <TableHead>{t('dashboard.colCreated')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="font-mono text-xs text-muted-foreground" title={o.id}>
                      {o.id.slice(0, 10)}…
                    </TableCell>
                    <TableCell className="font-medium tabular-nums">{fmtAmount(o.amountCents)}</TableCell>
                    <TableCell className="text-muted-foreground">{channelLabel(o.channel)}</TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANT[o.status] ?? 'secondary'}>{statusLabel(o.status)}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground tabular-nums">{fmtDate(o.createdAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
