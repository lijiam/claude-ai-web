import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../store/auth'

export function Header() {
  const { t } = useTranslation()
  const { token, clear } = useAuth()
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div className={`nav-wrap${scrolled ? ' nav-scrolled' : ''}`}>
      <header className="nav-bar">
        <Link to="/" className="nav-brand">
          <span className="nav-brand-mark" aria-hidden />
          {t('nav.brand')}
        </Link>

        <nav className="nav-links">
          {token && (
            <NavLink to="/dashboard" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
              {t('nav.dashboard')}
            </NavLink>
          )}
        </nav>

        <div className="nav-actions">
          {token ? (
            <button className="nav-btn nav-btn-ghost" onClick={clear}>{t('nav.logout')}</button>
          ) : (
            <>
              <Link to="/login" className="nav-btn nav-btn-ghost">{t('nav.login')}</Link>
              <Link to="/register" className="nav-btn nav-btn-primary">{t('nav.quote')}</Link>
            </>
          )}
        </div>
      </header>
    </div>
  )
}
