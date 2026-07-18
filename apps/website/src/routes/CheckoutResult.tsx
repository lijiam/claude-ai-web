import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { CircleCheck, CircleX, Clock } from 'lucide-react'
import { orderApi, Order } from '../api/order'
import { getApiErrorMessage } from '../api/http'
import { GlowBackdrop } from '@/components/GlowBackdrop'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

type ResultKind = 'paid' | 'pending' | 'failed'

function mapStatus(orderStatus: string): ResultKind {
  if (orderStatus === 'paid') return 'paid'
  if (orderStatus === 'pending') return 'pending'
  return 'failed'
}

const KIND_STYLE: Record<ResultKind, { icon: typeof CircleCheck; wrap: string }> = {
  paid: { icon: CircleCheck, wrap: 'bg-emerald-400/10 text-emerald-300 ring-emerald-400/25' },
  pending: { icon: Clock, wrap: 'bg-amber-400/10 text-amber-300 ring-amber-400/25' },
  failed: { icon: CircleX, wrap: 'bg-destructive/10 text-destructive ring-destructive/25' },
}

export function CheckoutResult() {
  const { orderId = '' } = useParams<{ orderId?: string }>()
  const { t, i18n } = useTranslation()
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    orderApi
      .getOne(orderId)
      .then(setOrder)
      .catch((err) => toast.error(getApiErrorMessage(err, t('common.failed'))))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId])

  const locale = i18n.language === 'zh' ? 'zh-CN' : 'en-US'

  return (
    <div className="relative mx-auto w-full max-w-lg px-6 py-16">
      <GlowBackdrop />
      <Card className="relative">
        <CardContent className="flex flex-col items-center gap-5 p-8 text-center">
          {loading || !order ? (
            <>
              <Skeleton className="size-16 rounded-full" />
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-24 w-full" />
            </>
          ) : (
            <ResultBody order={order} locale={locale} />
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function ResultBody({ order, locale }: { order: Order; locale: string }) {
  const { t } = useTranslation()
  const kind = mapStatus(order.status)
  const { icon: Icon, wrap } = KIND_STYLE[kind]
  const title = t(`checkout.result${kind === 'paid' ? 'Paid' : kind === 'pending' ? 'Pending' : 'Failed'}Title`)
  const desc = t(`checkout.result${kind === 'paid' ? 'Paid' : kind === 'pending' ? 'Pending' : 'Failed'}Desc`)

  return (
    <>
      <div className={cn('flex size-16 items-center justify-center rounded-full ring-1', wrap)}>
        <Icon className="size-8" aria-hidden />
      </div>
      <div>
        <h1 className="font-display text-2xl font-bold">{title}</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">{desc}</p>
      </div>

      <dl className="grid w-full gap-2.5 rounded-xl border border-border bg-black/20 p-4 text-left text-sm">
        <div className="flex items-start justify-between gap-4">
          <dt className="shrink-0 text-muted-foreground">{t('checkout.orderId')}</dt>
          <dd className="font-mono text-xs break-all text-secondary-foreground">{order.id}</dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted-foreground">{t('checkout.amount')}</dt>
          <dd className="font-medium tabular-nums">¥{(order.amountCents / 100).toFixed(2)}</dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="text-muted-foreground">{t('checkout.channel')}</dt>
          <dd>{order.channel === 'cardkey' ? t('checkout.channelCardkey') : order.channel}</dd>
        </div>
        {order.paidAt && (
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">{t('checkout.paidAt')}</dt>
            <dd className="tabular-nums">{new Date(order.paidAt).toLocaleString(locale)}</dd>
          </div>
        )}
      </dl>

      <div className="grid w-full gap-3 sm:grid-cols-2">
        <Button asChild variant="gradient">
          <Link to="/dashboard">{t('checkout.goDashboard')}</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/pricing">{t('checkout.morePlans')}</Link>
        </Button>
      </div>
    </>
  )
}
