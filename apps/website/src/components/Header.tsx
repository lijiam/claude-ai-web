import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Globe } from 'lucide-react'
import { useAuth } from '../store/auth'

export function Header() {
  const { t, i18n } = useTranslation()
  const { token, clear } = useAuth()
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const navCls = ({ isActive }: { isActive: boolean }) => (isActive ? 'nav-link active' : 'nav-link')
  const toggleLang = () => i18n.changeLanguage(i18n.language === 'zh' ? 'en' : 'zh')

  return (
    <div className={`nav-wrap${scrolled ? ' nav-scrolled' : ''}`}>
      <header className="nav-bar">
        <Link to="/" className="nav-brand">
          <span className="nav-brand-mark" aria-hidden />
          {t('nav.brand')}
        </Link>

        <nav className="nav-links">
          <NavLink to="/" end className={navCls}>
            {t('nav.home')}
          </NavLink>
          <NavLink to="/pricing" className={navCls}>
            {t('nav.pricing')}
          </NavLink>
          {token && (
            <NavLink to="/dashboard" className={navCls}>
              {t('nav.dashboard')}
            </NavLink>
          )}
        </nav>

        <div className="nav-actions">
          <button
            className="nav-btn nav-btn-ghost"
            onClick={toggleLang}
            aria-label={t('common.language')}
            style={{ gap: 6, padding: '0 14px' }}
          >
            <Globe size={15} aria-hidden />
            {i18n.language === 'zh' ? 'EN' : '中文'}
          </button>
          {token ? (
            <button className="nav-btn nav-btn-ghost" onClick={clear}>
              {t('nav.logout')}
            </button>
          ) : (
            <>
              <Link to="/login" className="nav-btn nav-btn-ghost">
                {t('nav.login')}
              </Link>
              <Link to="/register" className="nav-btn nav-btn-primary">
                {t('nav.quote')}
              </Link>
            </>
          )}
        </div>
      </header>
    </div>
  )
}
