import { useEffect } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowRight, LogIn, User, X } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useLanguage } from '../../contexts/LanguageContext'
import { cn, localize } from '../../utils'
import Logo from '../common/Logo'
import LanguageSwitcher from '../common/LanguageSwitcher'
import { useProducts } from '../../contexts/ProductsContext'

export default function MobileMenu({ open, onClose }) {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const { user } = useAuth()
  const { categories } = useProducts()
  const location = useLocation()

  useEffect(() => {
    onClose()
  }, [location.pathname])

  useEffect(() => {
    if (!open) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  if (!open) return null

  const links = [
    { to: '/', label: t('nav.home') },
    { to: '/shop', label: t('nav.shop') },
    { to: '/categories', label: t('nav.categories') },
    { to: '/info/about', label: t('nav.about') },
  ]

  return (
    <div className="fixed inset-0 z-[95] lg:hidden">
      <button
        type="button"
        className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]"
        onClick={onClose}
        aria-label={t('common.close')}
      />
      <div className="relative flex h-full w-[88%] max-w-sm flex-col bg-canvas shadow-float animate-slide-in">
        <div className="flex items-center justify-between border-b border-line px-5 py-5">
          <Logo onClick={onClose} />
          <button
            type="button"
            onClick={onClose}
            className="grid h-10 w-10 place-items-center rounded-full border border-line text-ink"
            aria-label={t('aria.closeMenu')}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-7">
          <nav className="space-y-1">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    'flex items-center justify-between rounded-xl px-3 py-3.5 text-xl font-medium tracking-[-0.02em] transition',
                    isActive ? 'bg-white text-ink' : 'text-ink/75 hover:bg-white hover:text-ink',
                  )
                }
              >
                {link.label}
                <ArrowRight className="h-4 w-4 text-muted rtl-flip" />
              </NavLink>
            ))}
          </nav>

          <div className="my-7 h-px bg-line" />

          <p className="mb-3 px-3 text-[9px] font-semibold uppercase tracking-[0.18em] text-muted">
            {t('nav.categories')}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {categories.map((category) => (
              <Link
                key={category.id}
                to={`/categories/${category.slug}`}
                onClick={onClose}
                className="rounded-xl border border-line bg-white px-3.5 py-3 text-sm text-ink transition hover:border-ink"
              >
                {localize(language, category.nameEn, category.nameAr)}
              </Link>
            ))}
          </div>

          <div className="my-7 h-px bg-line" />

          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-muted">{t('nav.language')}</span>
            <LanguageSwitcher />
          </div>
        </div>

        <div className="border-t border-line p-5">
          <Link to={user ? '/account' : '/auth/login'} onClick={onClose} className="btn-primary w-full">
            {user ? (
              <>
                <User className="h-4 w-4" />
                {t('account.title')}
              </>
            ) : (
              <>
                <LogIn className="h-4 w-4" />
                {t('auth.login')}
              </>
            )}
          </Link>
          <p className="mt-4 text-center text-[10px] uppercase tracking-[0.14em] text-muted">
            {t('footer.location')}
          </p>
        </div>
      </div>
    </div>
  )
}
