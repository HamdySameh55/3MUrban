import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowRight, Heart, Package, ShoppingBag, User } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useOrders } from '../../contexts/OrdersContext'
import { useWishlist } from '../../contexts/WishlistContext'
import { useLanguage } from '../../contexts/LanguageContext'
import { formatCurrency, formatDate } from '../../utils'
import StatusBadge from '../../components/common/StatusBadge'
import EmptyState from '../../components/common/EmptyState'

export default function AccountOverviewPage() {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const { user } = useAuth()
  const { getOrdersForCustomer, loading } = useOrders()
  const { count: wishlistCount } = useWishlist()

  const orders = getOrdersForCustomer(user.email)
  const totalSpent = orders
    .filter((order) => order.status !== 'cancelled')
    .reduce((sum, order) => sum + order.total, 0)
  const recentOrders = orders.slice(0, 3)

  const stats = [
    {
      label: t('account.totalOrders'),
      value: orders.length,
      Icon: Package,
      to: '/account/orders',
    },
    {
      label: t('account.totalSpent'),
      value: formatCurrency(totalSpent, language),
      Icon: ShoppingBag,
      to: '/account/orders',
    },
    {
      label: t('account.wishlistItems'),
      value: wishlistCount,
      Icon: Heart,
      to: '/account/wishlist',
    },
  ]

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-line bg-white p-6 sm:p-7">
        <p className="eyebrow mb-2">{t('account.eyebrow')}</p>
        <h2 className="text-2xl font-medium tracking-[-0.035em] text-ink sm:text-3xl">
          {t('account.welcome', { name: user.name.split(' ')[0] })}
        </h2>
        <p className="mt-2 text-[13px] leading-6 text-muted">{t('account.ordersSubtitle')}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map(({ label, value, Icon, to }) => (
          <Link
            key={label}
            to={to}
            className="group rounded-2xl border border-line bg-white p-5 transition hover:border-ink"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-muted">{label}</p>
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-sand text-muted transition group-hover:bg-ink group-hover:text-white">
                <Icon className="h-4 w-4" strokeWidth={1.6} />
              </span>
            </div>
            <p className="mt-4 text-2xl font-medium tracking-[-0.04em] text-ink">{value}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-2xl border border-line bg-white">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
              {t('account.recentOrders')}
            </h3>
            <Link
              to="/account/orders"
              className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-[0.08em] text-muted transition hover:text-ink"
            >
              {t('admin.viewAll')}
              <ArrowRight className="h-3 w-3 rtl-flip" />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="skeleton h-14 w-full rounded-xl" />
              ))}
            </div>
          ) : recentOrders.length === 0 ? (
            <EmptyState
              icon={Package}
              title={t('account.noOrders')}
              body={t('account.noOrdersBody')}
              actionLabel={t('account.browse')}
              actionTo="/shop"
              className="py-12"
            />
          ) : (
            <div className="divide-y divide-line/70">
              {recentOrders.map((order) => (
                <Link
                  key={order.id}
                  to={`/account/orders/${order.id}`}
                  className="flex items-center gap-4 px-5 py-4 transition hover:bg-canvas/50"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-medium text-ink">{order.id}</p>
                    <p className="mt-0.5 text-[10px] text-muted">
                      {formatDate(order.date, language)} · {t('account.itemCount', { count: order.items.length })}
                    </p>
                  </div>
                  <StatusBadge status={order.status} />
                  <p className="w-20 text-end text-[12px] font-medium text-ink">
                    {formatCurrency(order.total, language)}
                  </p>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted rtl-flip" />
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-line bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
              {t('account.profile')}
            </h3>
            <Link
              to="/account/profile"
              className="grid h-8 w-8 place-items-center rounded-full border border-line text-muted transition hover:border-ink hover:text-ink"
              aria-label={t('account.editProfile')}
            >
              <User className="h-3.5 w-3.5" />
            </Link>
          </div>
          <dl className="mt-4 space-y-3.5 text-[12px]">
            <div>
              <dt className="text-[9px] uppercase tracking-[0.12em] text-muted">{t('account.fullName')}</dt>
              <dd className="mt-1 text-ink">{user.name}</dd>
            </div>
            <div>
              <dt className="text-[9px] uppercase tracking-[0.12em] text-muted">{t('account.email')}</dt>
              <dd className="mt-1 break-all text-ink">{user.email}</dd>
            </div>
            <div>
              <dt className="text-[9px] uppercase tracking-[0.12em] text-muted">{t('account.phone')}</dt>
              <dd className="mt-1 text-ink">{user.phone || '—'}</dd>
            </div>
            <div>
              <dt className="text-[9px] uppercase tracking-[0.12em] text-muted">{t('account.dateJoined')}</dt>
              <dd className="mt-1 text-ink">{formatDate(user.joined, language)}</dd>
            </div>
          </dl>
          <Link to="/account/profile" className="btn-secondary btn-sm mt-5 w-full">
            {t('account.editProfile')}
          </Link>
        </section>
      </div>
    </div>
  )
}
