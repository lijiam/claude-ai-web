import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../store/auth'

export function Footer() {
  const { t } = useTranslation()
  const token = useAuth((s) => s.token)

  return (
    <footer className="mt-20 border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-10 md:flex-row md:items-start md:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden
              className="size-5 rounded-md bg-gradient-to-br from-brand-pink to-brand-blue shadow-[0_4px_16px_rgba(255,148,180,0.4)]"
            />
            <span className="font-display text-base font-extrabold tracking-wide">{t('nav.brand')}</span>
          </div>
          <p className="mt-2.5 text-sm text-muted-foreground">{t('footer.tagline')}</p>
        </div>

        <nav className="flex gap-14 text-sm">
          <div className="grid gap-2.5">
            <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              {t('footer.product')}
            </span>
            <Link to="/" className="text-secondary-foreground transition-colors hover:text-foreground">
              {t('nav.home')}
            </Link>
            <Link to="/pricing" className="text-secondary-foreground transition-colors hover:text-foreground">
              {t('nav.pricing')}
            </Link>
          </div>
          <div className="grid gap-2.5">
            <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              {t('footer.account')}
            </span>
            {token ? (
              <Link to="/dashboard" className="text-secondary-foreground transition-colors hover:text-foreground">
                {t('nav.dashboard')}
              </Link>
            ) : (
              <>
                <Link to="/login" className="text-secondary-foreground transition-colors hover:text-foreground">
                  {t('nav.login')}
                </Link>
                <Link to="/register" className="text-secondary-foreground transition-colors hover:text-foreground">
                  {t('nav.register')}
                </Link>
              </>
            )}
            <Link to="/feedback" className="text-secondary-foreground transition-colors hover:text-foreground">
              {t('feedback.entry')}
            </Link>
          </div>
        </nav>
      </div>
      <div className="border-t border-border">
        <p className="mx-auto max-w-6xl px-6 py-5 text-xs text-muted-foreground">
          © {new Date().getFullYear()} {t('nav.brand')} · {t('footer.rights')}
        </p>
      </div>
    </footer>
  )
}
