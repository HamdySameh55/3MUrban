import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowRight, Package } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useOrders } from '../../contexts/OrdersContext'
import { useLanguage } from '../../contexts/LanguageContext'
import { cn, formatCurrency, formatDate } from '../../utils'
import StatusBadge from '../../components/common/StatusBadge'
import EmptyState from '../../components/common/EmptyState'

const statusTabs = ['all', 'pending', 'processing', 'shipped', 'delivered', 'cancelled']

export default function OrdersPage() {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const { user } = useAuth()
  const { getOrdersForCustomer, loading } = useOrders()
  const [status, setStatus] = useState('all')

  const orders = getOrdersForCustomer(user.email)
  const filtered = useMemo(
    () => (status === 'all' ? orders : orders.filter((order) => order.status === status)),
    [orders, status],
  )

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-medium tracking-[-0.03em] text-ink">{t('account.ordersTitle')}</h2>
        <p className="mt-1.5 text-[12px] text-muted">{t('account.ordersSubtitle')}</p>
      </div>

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
        {statusTabs.map((tab) => {
          const count = tab === 'all' ? orders.length : orders.filter((order) => order.status === tab).length
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setStatus(tab)}
              className={cn(
                'shrink-0 rounded-full border px-3.5 py-2 text-[10px] font-medium uppercase tracking-[0.08em] transition',
                status === tab
                  ? 'border-ink bg-ink text-white'
                  : 'border-line bg-white text-muted hover:border-ink hover:text-ink',
              )}
            >
              {tab === 'all' ? t('common.all') : t(`status.${tab}`)}
              <span className={cn('ms-1.5', status === tab ? 'text-white/60' : 'text-muted/60')}>{count}</span>
            </button>
          )
        })}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="skeleton h-24 w-full rounded-2xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Package}
          title={status === 'all' ? t('account.noOrders') : t('admin.noOrders')}
          body={t('account.noOrdersBody')}
          actionLabel={t('account.browse')}
          actionTo="/shop"
          className="rounded-2xl border border-dashed border-line bg-white/50"
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          <div className="hidden grid-cols-[1fr_1fr_0.7fr_0.8fr_auto] gap-4 border-b border-line bg-canvas/60 px-5 py-3 text-[9px] font-semibold uppercase tracking-[0.12em] text-muted sm:grid">
            <span>{t('admin.orders')}</span>
            <span>{t('admin.date')}</span>
            <span>{t('admin.items')}</span>
            <span>{t('admin.total')}</span>
            <span className="text-end">{t('admin.status')}</span>
          </div>

          <div className="divide-y divide-line/70">
            {filtered.map((order) => (
              <Link
                key={order.id}
                to={`/account/orders/${order.id}`}
                className="group grid gap-3 px-5 py-4 transition hover:bg-canvas/50 sm:grid-cols-[1fr_1fr_0.7fr_0.8fr_auto] sm:items-center sm:gap-4"
              >
                <div className="flex items-center justify-between gap-3 sm:block">
                  <span className="text-[12px] font-medium text-ink">{order.id}</span>
                  <StatusBadge status={order.status} className="sm:hidden" />
                </div>
                <span className="text-[11px] text-muted">{formatDate(order.date, language)}</span>
                <span className="text-[11px] text-muted">
                  {t('account.itemCount', { count: order.items.reduce((sum, item) => sum + item.quantity, 0) })}
                </span>
                <span className="text-[12px] font-medium text-ink">{formatCurrency(order.total, language)}</span>
                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <StatusBadge status={order.status} className="hidden sm:inline-flex" />
                  <ArrowRight className="h-3.5 w-3.5 text-muted transition group-hover:text-ink rtl-flip" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
