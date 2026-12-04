import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Heart,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  SlidersHorizontal,
  User,
  LockKeyhole,
  ArrowRight,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useLanguage } from '../../contexts/LanguageContext'
import { useToast } from '../../contexts/ToastContext'
import { cn, formatDate, getInitials } from '../../utils'
import Breadcrumbs from '../common/Breadcrumbs'

export default function AccountLayout() {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const { user, logout } = useAuth()
  const { addToast } = useToast()
  const navigate = useNavigate()

  if (!user) {
    return (
      <div className="container-luxe py-20 sm:py-28">
        <div className="mx-auto max-w-lg rounded-2xl border border-line bg-white px-6 py-14 text-center shadow-soft">
          <span className="mx-auto mb-6 grid h-16 w-16 place-items-center rounded-full bg-sand text-ink">
            <LockKeyhole className="h-6 w-6" strokeWidth={1.4} />
          </span>
          <h1 className="text-3xl font-medium tracking-[-0.04em] text-ink">{t('account.loginRequired')}</h1>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-7 text-muted">{t('account.loginRequiredBody')}</p>
          <Link to="/auth/login" className="btn-primary mt-7">
            {t('account.signIn')}
            <ArrowRight className="h-4 w-4 rtl-flip" />
          </Link>
        </div>
      </div>
    )
  }

  const navItems = [
    { to: '/account', end: true, label: t('account.overview'), Icon: LayoutDashboard },
    { to: '/account/profile', label: t('account.profile'), Icon: User },
    { to: '/account/orders', label: t('account.orders'), Icon: Package },
    { to: '/account/wishlist', label: t('account.wishlist'), Icon: Heart },
    { to: '/account/addresses', label: t('account.addresses'), Icon: MapPin },
    { to: '/account/settings', label: t('account.settings'), Icon: SlidersHorizontal },
  ]

  const handleLogout = () => {
    logout()
    addToast(t('auth.loggedOut'), 'info')
    navigate('/')
  }

  return (
    <div className="container-luxe py-8 sm:py-12">
      <Breadcrumbs
        items={[{ label: t('nav.home'), to: '/' }, { label: t('account.title') }]}
        className="mb-7"
      />
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow mb-3">{t('account.eyebrow')}</p>
          <h1 className="page-heading">{t('account.title')}</h1>
        </div>
        <p className="text-[11px] text-muted">
          {t('account.memberSince', { date: formatDate(user.joined, language) })}
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[240px_1fr] xl:gap-12">
        <aside>
          <div className="sticky top-28">
            <div className="mb-5 flex items-center gap-3 rounded-2xl border border-line bg-white p-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink text-xs font-semibold text-white">
                {getInitials(user.name)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink">{user.name}</p>
                <p className="truncate text-[10px] text-muted">{user.email}</p>
              </div>
            </div>

            <nav className="no-scrollbar flex gap-1 overflow-x-auto rounded-xl border border-line bg-white p-1.5 lg:flex-col">
              {navItems.map(({ to, end, label, Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cn(
                      'flex shrink-0 items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-[12px] transition lg:w-full',
                      isActive
                        ? 'bg-sand font-medium text-ink'
                        : 'text-muted hover:bg-canvas hover:text-ink',
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={1.6} />
                  <span className="whitespace-nowrap">{label}</span>
                </NavLink>
              ))}
              <button
                type="button"
                onClick={handleLogout}
                className="flex shrink-0 items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-[12px] text-muted transition hover:bg-canvas hover:text-danger lg:mt-1 lg:w-full"
              >
                <LogOut className="h-4 w-4 shrink-0 rtl-flip" strokeWidth={1.6} />
                <span className="whitespace-nowrap">{t('account.signOut')}</span>
              </button>
            </nav>
          </div>
        </aside>

        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
