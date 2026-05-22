import { Button } from 'antd'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

export function Landing() {
  const { t } = useTranslation()
  return (
    <main style={{ padding: '80px 24px', textAlign: 'center' }}>
      <h1 style={{ fontSize: 48 }}>{t('landing.hero')}</h1>
      <Link to="/pricing">
        <Button type="primary" size="large" style={{ marginTop: 24 }}>
          {t('landing.cta')}
        </Button>
      </Link>
    </main>
  )
}
