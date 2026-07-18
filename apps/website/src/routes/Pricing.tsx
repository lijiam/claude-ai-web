import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { PackageOpen } from 'lucide-react'
import { productApi, Product } from '../api/product'
import { getApiErrorMessage } from '../api/http'
import { useAuth } from '../store/auth'
import { levelLabel } from '@/lib/levels'
import SpotlightCard from '../components/react-bits/SpotlightCard'
import GradientText from '../components/react-bits/GradientText'
import FadeContent from '../components/react-bits/FadeContent'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

export function Pricing() {
  const { t, i18n } = useTranslation()
  const [items, setItems] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const token = useAuth((s) => s.token)
  const nav = useNavigate()

  useEffect(() => {
    productApi
      .list()
      .then(setItems)
      .catch((err) => toast.error(getApiErrorMessage(err, t('common.failed'))))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function buy(p: Product) {
    if (!token) return nav('/login')
    nav(`/checkout/${p.id}`)
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-14">
      <GradientText
        colors={['#3A29FF', '#FF94B4', '#FF3232', '#FF94B4', '#3A29FF']}
        animationSpeed={6}
        className="font-display text-4xl font-extrabold md:text-5xl"
      >
        {t('pricing.title')}
      </GradientText>
      <p className="mt-3 text-muted-foreground">{t('pricing.subtitle')}</p>

      {loading ? (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-80 rounded-3xl" />
          <Skeleton className="h-80 rounded-3xl" />
          <Skeleton className="h-80 rounded-3xl" />
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-20 text-center">
          <div className="flex size-12 items-center justify-center rounded-xl bg-white/5 text-muted-foreground">
            <PackageOpen className="size-6" aria-hidden />
          </div>
          <p className="text-muted-foreground">{t('pricing.empty')}</p>
        </div>
      ) : (
        <div className="mt-10 grid items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p, i) => (
            <FadeContent key={p.id} blur duration={700} delay={i * 120} initialOpacity={0} className="h-full">
              <SpotlightCard className="flex h-full flex-col" spotlightColor="rgba(255, 148, 180, 0.2)">
                <h3 className="font-display text-xl font-bold text-white">
                  {i18n.language === 'zh' ? p.name : p.nameEn}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.description}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Badge variant="secondary">{t('pricing.days', { n: p.durationDays })}</Badge>
                  <Badge>{levelLabel(p.level)}</Badge>
                </div>
                <p className="mt-auto bg-gradient-to-r from-brand-pink to-brand-blue bg-clip-text pt-8 font-display text-4xl font-extrabold tabular-nums text-transparent">
                  ¥{(p.priceCents / 100).toFixed(2)}
                </p>
                <Button variant="gradient" block className="mt-5" onClick={() => buy(p)}>
                  {t('pricing.buyNow')}
                </Button>
              </SpotlightCard>
            </FadeContent>
          ))}
        </div>
      )}
    </div>
  )
}
