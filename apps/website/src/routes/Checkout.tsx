import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ArrowLeft, KeyRound, PackageOpen } from 'lucide-react'
import { orderApi } from '../api/order'
import { productApi, Product } from '../api/product'
import { getApiErrorMessage } from '../api/http'
import { levelLabel } from '@/lib/levels'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioCardItem, RadioGroup } from '@/components/ui/radio-group'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'

export function Checkout() {
  const { productId = '' } = useParams<{ productId?: string }>()
  const nav = useNavigate()
  const { t, i18n } = useTranslation()
  const [loading, setLoading] = useState(true)
  const [product, setProduct] = useState<Product | null>(null)
  const [channel, setChannel] = useState('cardkey')
  const [cardKeyCode, setCardKeyCode] = useState('')
  const [codeError, setCodeError] = useState<string>()
  const [paying, setPaying] = useState(false)

  useEffect(() => {
    productApi
      .list()
      .then((items) => setProduct(items.find((p) => p.id === productId) ?? null))
      .catch((err) => toast.error(getApiErrorMessage(err, t('common.failed'))))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId])

  async function submit() {
    if (!product || paying) return
    if (channel === 'cardkey' && !cardKeyCode.trim()) {
      setCodeError(t('checkout.cardKeyRequired'))
      return
    }
    setPaying(true)
    try {
      const order = await orderApi.create(product.id, channel)
      if (channel === 'cardkey') {
        const paid = await orderApi.pay(order.id, { cardKeyCode: cardKeyCode.trim() })
        toast.success(t('checkout.paid'))
        nav(`/checkout/result/${paid.id}`)
      }
      // 其他通道 Plan 2 / Plan 4 实现
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.failed')))
    } finally {
      setPaying(false)
    }
  }

  const name = product ? (i18n.language === 'zh' ? product.name : product.nameEn) : ''
  const price = product ? `¥${(product.priceCents / 100).toFixed(2)}` : ''

  return (
    <div className="mx-auto w-full max-w-4xl px-6 py-12">
      <Link
        to="/pricing"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {t('checkout.backToPricing')}
      </Link>
      <h1 className="mb-8 font-display text-3xl font-bold">{t('checkout.title')}</h1>

      {loading ? (
        <div className="flex flex-col gap-6 lg:flex-row-reverse">
          <Skeleton className="h-64 lg:w-[380px]" />
          <Skeleton className="h-64 flex-1" />
        </div>
      ) : !product ? (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-xl bg-white/5 text-muted-foreground">
            <PackageOpen className="size-6" aria-hidden />
          </div>
          <p className="font-medium">{t('checkout.notFound')}</p>
          <Button asChild variant="outline" size="sm" className="mt-1">
            <Link to="/pricing">{t('checkout.backToPricing')}</Link>
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-6 lg:flex-row-reverse">
          {/* Order summary */}
          <Card className="h-fit lg:sticky lg:top-24 lg:w-[380px] lg:shrink-0">
            <CardHeader>
              <CardTitle className="text-base text-muted-foreground">{t('checkout.summary')}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div>
                <p className="font-display text-xl font-bold">{name}</p>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{product.description}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary">
                  {t('checkout.duration')} · {t('pricing.days', { n: product.durationDays })}
                </Badge>
                <Badge>{t('checkout.level')} · {levelLabel(product.level)}</Badge>
              </div>
              <Separator />
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-muted-foreground">{t('checkout.total')}</span>
                <span className="font-display text-3xl font-extrabold tabular-nums">{price}</span>
              </div>
              <Button variant="gradient" size="lg" block loading={paying} onClick={submit}>
                {t('checkout.payNow')}
              </Button>
            </CardContent>
          </Card>

          {/* Payment method */}
          <Card className="flex-1">
            <CardHeader>
              <CardTitle className="text-base text-muted-foreground">{t('checkout.channel')}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-5">
              <RadioGroup value={channel} onValueChange={setChannel}>
                <RadioCardItem value="cardkey">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <KeyRound className="size-5" aria-hidden />
                  </span>
                  <span className="flex-1">
                    <span className="block font-medium">{t('checkout.channelCardkey')}</span>
                    <span className="mt-0.5 block text-sm text-muted-foreground">
                      {t('checkout.channelCardkeyDesc')}
                    </span>
                  </span>
                </RadioCardItem>
              </RadioGroup>

              {channel === 'cardkey' && (
                <div className="grid gap-2">
                  <Label htmlFor="cardkey-code">{t('checkout.cardKeyCode')}</Label>
                  <Input
                    id="cardkey-code"
                    autoComplete="off"
                    spellCheck={false}
                    placeholder={t('checkout.cardKeyHint')}
                    value={cardKeyCode}
                    onChange={(e) => setCardKeyCode(e.target.value)}
                    onFocus={() => setCodeError(undefined)}
                    aria-invalid={!!codeError}
                    aria-describedby="cardkey-code-error"
                    className="font-mono"
                  />
                  {codeError && (
                    <p id="cardkey-code-error" role="alert" className="text-xs text-destructive">
                      {codeError}
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
