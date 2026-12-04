import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../../contexts/AuthContext'
import {
  Bell,
  CheckCheck,
  ChevronDown,
  ExternalLink,
  Menu,
  Package,
  ShoppingCart,
  Store,
  UserPlus,
} from 'lucide-react'
import { useClickOutside } from '../../../hooks'
import { cn } from '../../../utils'
import LanguageSwitcher from '../../common/LanguageSwitcher'

export default function AdminTopbar({ onMenuOpen }) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const adminName = user?.name || 'Store Admin'
  const adminInitials = adminName.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()
  const [notifications, setNotifications] = useState([
    { id: 1, type: 'order', textKey: 'notificationOrder', unread: true, to: '/admin/orders/ORD-1053' },
    { id: 2, type: 'stock', textKey: 'notificationStock', unread: true, to: '/admin/products' },
    { id: 3, type: 'customer', textKey: 'notificationCustomer', unread: true, to: '/admin/customers' },
  ])

  const notificationsRef = useClickOutside(() => setNotificationsOpen(false))
  const profileRef = useClickOutside(() => setProfileOpen(false))
  const unreadCount = notifications.filter((notification) => notification.unread).length

  const title = useMemo(() => {
    const path = location.pathname.replace(/\/$/, '')
    if (path === '/admin') return t('admin.dashboard')
    if (path === '/admin/products/new') return t('admin.addProduct')
    if (/^\/admin\/products\/[^/]+\/edit$/.test(path)) return t('admin.editProduct')
    if (path === '/admin/products') return t('admin.products')
    if (path === '/admin/categories') return t('admin.categories')
    if (/^\/admin\/orders\/[^/]+$/.test(path)) return t('admin.orderDetails', { id: path.split('/').pop() })
    if (path === '/admin/orders') return t('admin.orders')
    if (path === '/admin/customers') return t('admin.customers')
    if (path === '/admin/analytics') return t('admin.analytics')
    return t('admin.dashboard')
  }, [location.pathname, t])

  const notificationIcons = {
    order: ShoppingCart,
    stock: Package,
    customer: UserPlus,
  }

  const markAllRead = () => {
    setNotifications((current) => current.map((item) => ({ ...item, unread: false })))
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <div className="flex h-[74px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onMenuOpen}
          className="grid h-10 w-10 place-items-center rounded-lg border border-line text-ink lg:hidden"
          aria-label={t('admin.openMenu')}
        >
          <Menu className="h-4.5 w-4.5" />
        </button>

        <div className="min-w-0 flex-1">
          <p className="hidden text-[9px] font-medium uppercase tracking-[0.18em] text-muted sm:block">
            {t('admin.brand')}
          </p>
          <h1 className="truncate text-lg font-medium tracking-[-0.02em] text-ink">{title}</h1>
        </div>

        <LanguageSwitcher className="hidden sm:inline-flex" compact />
        <Link
          to="/"
          className="hidden h-10 w-10 place-items-center rounded-full border border-line text-muted transition hover:border-ink hover:text-ink sm:grid"
          aria-label={t('admin.viewStore')}
        >
          <Store className="h-4 w-4" />
        </Link>

        <div ref={notificationsRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setNotificationsOpen((current) => !current)
              setProfileOpen(false)
            }}
            className="relative grid h-10 w-10 place-items-center rounded-full border border-line text-muted transition hover:border-ink hover:text-ink"
            aria-label={t('admin.notifications')}
            aria-expanded={notificationsOpen}
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute end-2 top-2 h-2 w-2 rounded-full border-2 border-white bg-accent" />
            )}
          </button>

          {notificationsOpen && (
            <div className="absolute end-0 top-12 z-50 w-[320px] overflow-hidden rounded-xl border border-line bg-white shadow-float animate-fade-in">
              <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
                  {t('admin.notifications')}
                </p>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="inline-flex items-center gap-1 text-[9px] font-medium uppercase tracking-[0.08em] text-muted hover:text-ink"
                  >
                    <CheckCheck className="h-3 w-3" />
                    {t('admin.markRead')}
                  </button>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 || unreadCount === 0 ? (
                  <p className="px-4 py-8 text-center text-xs text-muted">{t('admin.noNotifications')}</p>
                ) : (
                  notifications.map((notification) => {
                    const Icon = notificationIcons[notification.type] || Bell
                    return (
                      <button
                        key={notification.id}
                        type="button"
                        onClick={() => {
                          setNotifications((current) =>
                            current.map((item) =>
                              item.id === notification.id ? { ...item, unread: false } : item,
                            ),
                          )
                          setNotificationsOpen(false)
                          navigate(notification.to)
                        }}
                        className="flex w-full items-start gap-3 border-b border-line/60 px-4 py-3.5 text-start transition last:border-0 hover:bg-canvas"
                      >
                        <span
                          className={cn(
                            'mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full',
                            notification.unread ? 'bg-accent-soft text-accent-dark' : 'bg-sand text-muted',
                          )}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <span className="min-w-0 flex-1 text-[11px] leading-5 text-ink">
                          {t(`admin.${notification.textKey}`)}
                        </span>
                        {notification.unread && <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-accent" />}
                      </button>
                    )
                  })
                )}
              </div>
            </div>
          )}
        </div>

        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((current) => !current)
              setNotificationsOpen(false)
            }}
            className="flex items-center gap-2 rounded-full border border-line py-1 ps-1 pe-2 transition hover:border-ink"
            aria-expanded={profileOpen}
          >
            <span className="grid h-8 w-8 place-items-center rounded-full bg-ink text-[10px] font-semibold text-white">
              {adminInitials}
            </span>
            <span className="hidden text-start md:block">
              <span className="block text-[10px] font-medium text-ink">{adminName}</span>
              <span className="block text-[8px] text-muted">{t('admin.adminProfile')}</span>
            </span>
            <ChevronDown className="hidden h-3 w-3 text-muted md:block" />
          </button>

          {profileOpen && (
            <div className="absolute end-0 top-12 z-50 w-56 overflow-hidden rounded-xl border border-line bg-white shadow-float animate-fade-in">
              <div className="border-b border-line px-4 py-3.5">
                <p className="text-xs font-medium text-ink">{adminName}</p>
                <p className="mt-0.5 text-[10px] text-muted">{user?.email || ''}</p>
              </div>
              <Link
                to="/"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2.5 px-4 py-3 text-[11px] text-muted transition hover:bg-canvas hover:text-ink"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {t('admin.storefront')}
              </Link>
              <Link
                to="/admin/analytics"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2.5 px-4 py-3 text-[11px] text-muted transition hover:bg-canvas hover:text-ink"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {t('admin.analytics')}
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
