import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from 'antd'
import { useAuth } from '../store/auth'
import { LanguageSwitch } from './LanguageSwitch'

export function Header() {
  const { t } = useTranslation()
  const { token, clear } = useAuth()
  return (
    <header style={{ display: 'flex', alignItems: 'center', padding: '12px 24px', borderBottom: '1px solid #eee' }}>
      <Link to="/" style={{ marginRight: 24, fontWeight: 700 }}>Claude AI Web</Link>
      <nav style={{ display: 'flex', gap: 16, flex: 1 }}>
        <Link to="/">{t('nav.home')}</Link>
        <Link to="/pricing">{t('nav.pricing')}</Link>
        {token && <Link to="/dashboard">{t('nav.dashboard')}</Link>}
      </nav>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <LanguageSwitch />
        {token ? (
          <Button onClick={clear}>Logout</Button>
        ) : (
          <>
            <Link to="/login"><Button>{t('nav.login')}</Button></Link>
            <Link to="/register"><Button type="primary">{t('nav.register')}</Button></Link>
          </>
        )}
      </div>
    </header>
  )
}
