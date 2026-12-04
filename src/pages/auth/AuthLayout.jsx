import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, Quote } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useLanguage } from '../../contexts/LanguageContext'
import { localize } from '../../utils'
import Logo from '../../components/common/Logo'
import LanguageSwitcher from '../../components/common/LanguageSwitcher'

export default function AuthLayout() {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const { isAuthenticated, user } = useAuth()
  const location = useLocation()

  const isAuthEntry = location.pathname === '/auth/login' || location.pathname === '/auth/register'
  if (isAuthenticated && isAuthEntry) {
    const isAdmin = user?.role?.toLowerCase() === 'admin'
    return <Navigate to={isAdmin ? '/admin' : '/account'} replace />
  }

  return (
    <div className="grid min-h-screen bg-canvas lg:grid-cols-[1.05fr_0.95fr]">
      <aside className="relative hidden overflow-hidden bg-ink lg:block">
        <img
          src="/images/hero.jpg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/30 to-ink/10" />
        <div className="relative flex h-full flex-col justify-between p-10 xl:p-14">
          <Logo light />
          <div className="max-w-md">
            <Quote className="h-7 w-7 text-accent-light" />
            <p className="mt-6 text-3xl font-medium leading-[1.18] tracking-[-0.04em] text-white xl:text-4xl">
              {t('auth.welcomePanelTitle')}
            </p>
            <p className="mt-4 text-[13px] leading-7 text-white/60">{t('auth.welcomePanelBody')}</p>
          </div>
          <div className="flex items-center justify-between text-[9px] uppercase tracking-[0.18em] text-white/40">
            <span>{t('brand.tagline')}</span>
            <span>{t('footer.location')}</span>
          </div>
        </div>
      </aside>

      <main className="flex min-h-screen flex-col">
        <header className="flex items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <div className="lg:hidden">
            <Logo />
          </div>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-3">
            <LanguageSwitcher compact />
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted transition hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5 rtl-flip" />
              {t('nav.home')}
            </Link>
          </div>
        </header>

        <div className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8 sm:py-10">
          <div className="w-full max-w-[420px] animate-fade-up">
            <Outlet />
          </div>
        </div>

        <footer className="px-5 py-5 text-center sm:px-8">
          <p className="text-[10px] text-muted">
            {localize(language, '© 2026 3MUrban. All rights reserved.', '© ٢٠٢٦ 3MUrban. جميع الحقوق محفوظة.')}
          </p>
        </footer>
      </main>
    </div>
  )
}
