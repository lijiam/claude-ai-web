import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import BlurText from '../components/react-bits/BlurText'
import FadeContent from '../components/react-bits/FadeContent'
import GradientText from '../components/react-bits/GradientText'
import SpotlightCard from '../components/react-bits/SpotlightCard'
import Aurora from '../components/react-bits/Aurora'
import PillButton from '../components/react-bits/PillButton'

type Stat = { value: string; label: string }
type Pain = { title: string; desc: string }
type Step = { no: string; title: string; desc: string }
type Feature = { title: string; desc: string; tag: string }
type Plan = { name: string; badge: string; price: string; unit: string; feature: string; highlight: boolean }

export function Landing() {
  const { t } = useTranslation()
  const stats = t('landing.stats', { returnObjects: true }) as Stat[]
  const pains = t('landing.pains', { returnObjects: true }) as Pain[]
  const steps = t('landing.steps', { returnObjects: true }) as Step[]
  const features = t('landing.features', { returnObjects: true }) as Feature[]
  const plans = t('landing.plans', { returnObjects: true }) as Plan[]
  const shared = t('landing.pricingShared', { returnObjects: true }) as string[]

  return (
    <div className="lp">
      {/* Hero */}
      <section className="lp-hero">
        <div className="lp-hero-bg">
          <Aurora colorStops={['#3A29FF', '#FF94B4', '#FF3232']} amplitude={1.0} blend={0.55} speed={0.7} />
        </div>
        <div className="lp-hero-inner">
          <FadeContent blur duration={800} delay={50} initialOpacity={0}>
            <span className="lp-hero-tag">{t('landing.heroTag')}</span>
            <h1 className="lp-hero-title">
              <BlurText text={t('landing.heroLine1')} delay={100} animateBy="words" direction="bottom" className="lp-hero-line" />
              <GradientText
                colors={['#FF94B4', '#FF3232', '#FF94B4']}
                animationSpeed={6}
                className="lp-hero-line lp-hero-accent"
              >
                {t('landing.heroLine2')}
              </GradientText>
            </h1>
            <p className="lp-hero-sub">{t('landing.heroSub')}</p>
            <span className="lp-hero-badge">{t('landing.heroBadge')}</span>

            <div className="lp-hero-price">
              <span className="lp-hero-price-num">{t('landing.heroPrice')}</span>
              <span className="lp-hero-price-unit">{t('landing.heroPriceUnit')}</span>
              <span className="lp-hero-price-pill">{t('landing.heroPriceTag')}</span>
            </div>
            <p className="lp-hero-price-note">{t('landing.heroPriceNote')}</p>
            <p className="lp-hero-price-other">{t('landing.heroPriceOther')}</p>

            <div className="lp-hero-cta">
              <Link to="/login">
                <PillButton variant="primary">{t('landing.cta')}</PillButton>
              </Link>
              <Link to="/pricing">
                <PillButton variant="ghost">{t('landing.ctaContact')}</PillButton>
              </Link>
            </div>
          </FadeContent>
        </div>
      </section>

      {/* Stats bar */}
      <section className="lp-stats">
        {stats.map((s) => (
          <div className="lp-stat" key={s.label}>
            <div className="lp-stat-value">{s.value}</div>
            <div className="lp-stat-label">{s.label}</div>
          </div>
        ))}
      </section>

      {/* Pain points */}
      <section className="lp-section">
        <p className="lp-kicker">{t('landing.painKicker')}</p>
        <h2 className="lp-section-title">{t('landing.painTitle')}</h2>
        <div className="lp-grid lp-grid-4">
          {pains.map((p, i) => (
            <FadeContent blur duration={600} delay={i * 80} initialOpacity={0} key={p.title}>
              <div className="lp-pain-card">
                <h3 className="lp-card-title">{p.title}</h3>
                <p className="lp-card-desc">{p.desc}</p>
              </div>
            </FadeContent>
          ))}
        </div>
      </section>

      {/* Steps */}
      <section className="lp-section">
        <p className="lp-kicker">{t('landing.stepsKicker')}</p>
        <h2 className="lp-section-title">{t('landing.stepsTitle')}</h2>
        <p className="lp-section-sub">{t('landing.stepsSub')}</p>
        <div className="lp-grid lp-grid-3">
          {steps.map((s, i) => (
            <FadeContent blur duration={600} delay={i * 100} initialOpacity={0} key={s.no}>
              <div className="lp-step-card">
                <span className="lp-step-no">{s.no}</span>
                <h3 className="lp-card-title">{s.title}</h3>
                <p className="lp-card-desc">{s.desc}</p>
              </div>
            </FadeContent>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="lp-section">
        <h2 className="lp-section-title lp-section-title-lg">{t('landing.featuresTitle')}</h2>
        <div className="lp-grid lp-grid-3">
          {features.map((f, i) => (
            <FadeContent blur duration={600} delay={i * 70} initialOpacity={0} key={f.title}>
              <SpotlightCard className="lp-feature-card" spotlightColor="rgba(255, 148, 180, 0.18)">
                <h3 className="lp-card-title">{f.title}</h3>
                <p className="lp-card-desc">{f.desc}</p>
                <span className="lp-feature-tag">{f.tag}</span>
              </SpotlightCard>
            </FadeContent>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section className="lp-section lp-pricing">
        <h2 className="lp-section-title lp-section-title-lg lp-center">{t('landing.pricingTitle')}</h2>
        <p className="lp-section-sub lp-center">{t('landing.pricingSub')}</p>
        <div className="lp-grid lp-grid-4">
          {plans.map((p, i) => (
            <FadeContent blur duration={600} delay={i * 90} initialOpacity={0} key={p.name}>
              <SpotlightCard
                className={`lp-plan-card${p.highlight ? ' lp-plan-card-hl' : ''}`}
                spotlightColor="rgba(255, 148, 180, 0.2)"
              >
                <div className="lp-plan-head">
                  <span className="lp-plan-name">{p.name}</span>
                  <span className={`lp-plan-badge${p.highlight ? ' lp-plan-badge-hl' : ''}`}>{p.badge}</span>
                </div>
                <div className="lp-plan-price">
                  <span className={`lp-plan-price-num${p.highlight ? ' lp-plan-accent' : ''}`}>{p.price}</span>
                  <span className="lp-plan-price-unit">{p.unit}</span>
                </div>
                <p className="lp-plan-feature">{p.feature}</p>
              </SpotlightCard>
            </FadeContent>
          ))}
        </div>

        <div className="lp-shared">
          <p className="lp-shared-title">{t('landing.pricingSharedTitle')}</p>
          <ul className="lp-shared-list">
            {shared.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="lp-pricing-cta">
          <Link to="/pricing">
            <PillButton variant="primary">{t('landing.pricingCta')}</PillButton>
          </Link>
          <Link to="/login">
            <PillButton variant="ghost">{t('landing.pricingCtaSecondary')}</PillButton>
          </Link>
        </div>
      </section>
    </div>
  )
}
