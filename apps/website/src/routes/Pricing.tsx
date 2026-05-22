import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { productApi, Product } from '../api/product'
import { useAuth } from '../store/auth'
import SpotlightCard from '../components/react-bits/SpotlightCard'
import GradientText from '../components/react-bits/GradientText'
import FadeContent from '../components/react-bits/FadeContent'
import PillButton from '../components/react-bits/PillButton'

export function Pricing() {
  const { t, i18n } = useTranslation()
  const [items, setItems] = useState<Product[]>([])
  const token = useAuth((s) => s.token)
  const nav = useNavigate()

  useEffect(() => {
    productApi.list().then(setItems)
  }, [])

  function buy(p: Product) {
    if (!token) return nav('/login')
    nav(`/checkout/${p.id}`)
  }

  return (
    <div className="pricing-page">
      <GradientText
        colors={['#3A29FF', '#FF94B4', '#FF3232', '#FF94B4', '#3A29FF']}
        animationSpeed={6}
        className="pricing-title"
      >
        {t('pricing.title')}
      </GradientText>
      <div className="pricing-grid">
        {items.map((p, i) => (
          <FadeContent blur duration={700} delay={i * 120} initialOpacity={0} key={p.id}>
            <SpotlightCard className="pricing-card" spotlightColor="rgba(255, 148, 180, 0.2)">
              <h3 className="pricing-card-title">
                {i18n.language === 'zh' ? p.name : p.nameEn}
              </h3>
              <p className="pricing-card-desc">{p.description}</p>
              <div className="pricing-tags">
                <span className="pricing-tag pricing-tag-purple">{t('pricing.duration')}: {p.durationDays}</span>
                <span className="pricing-tag pricing-tag-magenta">{t('pricing.level')}: {p.level}</span>
              </div>
              <p className="pricing-card-price">¥{(p.priceCents / 100).toFixed(2)}</p>
              <PillButton variant="primary" block onClick={() => buy(p)}>
                {t('pricing.buyNow')}
              </PillButton>
            </SpotlightCard>
          </FadeContent>
        ))}
      </div>
    </div>
  )
}
