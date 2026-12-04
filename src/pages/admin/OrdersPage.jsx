import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ChevronLeft, ChevronRight, Eye, Search, ShoppingCart, X } from 'lucide-react'
import { useOrders } from '../../contexts/OrdersContext'
import { useLanguage } from '../../contexts/LanguageContext'
import { formatCurrency, formatDate } from '../../utils'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import EmptyState from '../../components/common/EmptyState'
import StatusBadge from '../../components/common/StatusBadge'

const PAGE_SIZE = 8
const statuses = ['all', 'pending', 'processing', 'shipped', 'delivered', 'cancelled']

export default function AdminOrdersPage() {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const { orders, loading } = useOrders()
  const [params] = useSearchParams()

  const [search, setSearch] = useState(params.get('customer') || '')
  const [status, setStatus] = useState('all')
  const [paymentStatus, setPaymentStatus] = useState('all')
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return orders.filter((order) => {
      if (query) {
        const haystack = [order.id, order.customerName, order.customerEmail]
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(query)) return false
      }
      if (status !== 'all' && order.status !== status) return false
      if (paymentStatus !== 'all' && order.paymentStatus !== paymentStatus) return false
      return true
    })
  }, [orders, search, status, paymentStatus])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const revenue = filtered
    .filter((order) => order.status !== 'cancelled')
    .reduce((sum, order) => sum + order.total, 0)

  useEffect(() => {
    setPage(1)
  }, [search, status, paymentStatus])

  useEffect(() => {
    if (page > totalPages) setPage(totalPages)
  }, [page, totalPages])

  return (
    <div>
      <AdminPageHeader
        eyebrow={t('admin.manage')}
        title={t('admin.orders')}
        subtitle={t('admin.analyticsSubtitle')}
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        {[
          { label: t('admin.totalOrders'), value: orders.length },
          { label: t('admin.revenue'), value: formatCurrency(revenue, language) },
          {
            label: t('status.pending'),
            value: orders.filter((order) => order.status === 'pending').length,
          },
        ].map((stat) => (
          <div key={stat.label} className="admin-card flex items-center justify-between py-3.5">
            <span className="text-[9px] font-semibold uppercase tracking-[0.12em] text-muted">{stat.label}</span>
            <span className="text-lg font-medium tracking-[-0.03em] text-ink">{stat.value}</span>
          </div>
        ))}
      </div>

      <div className="admin-card p-0">
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={`${t('admin.search')} ${t('admin.orders')}`}
              className="admin-input ps-9"
              aria-label={t('admin.search')}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute end-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted hover:text-ink"
                aria-label={t('common.clear')}
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="admin-input sm:w-40"
              aria-label={t('admin.status')}
            >
              {statuses.map((item) => (
                <option key={item} value={item}>
                  {item === 'all' ? t('admin.allStatuses') : t(`status.${item}`)}
                </option>
              ))}
            </select>
            <select
              value={paymentStatus}
              onChange={(event) => setPaymentStatus(event.target.value)}
              className="admin-input sm:w-40"
              aria-label={t('admin.paymentStatus')}
            >
              <option value="all">{t('admin.paymentStatus')}</option>
              <option value="paid">{t('status.paid')}</option>
              <option value="pending">{t('status.pending')}</option>
              <option value="refunded">{t('status.refunded')}</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="skeleton h-12 w-full rounded-lg" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={ShoppingCart} title={t('admin.noOrders')} body={t('admin.noProductsBody')} className="py-16" />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[820px]">
                <thead className="table-header">
                  <tr>
                    <th className="px-4 py-2.5 text-start font-semibold">{t('admin.orders')}</th>
                    <th className="px-3 py-2.5 text-start font-semibold">{t('admin.customer')}</th>
                    <th className="px-3 py-2.5 text-start font-semibold">{t('admin.date')}</th>
                    <th className="px-3 py-2.5 text-start font-semibold">{t('admin.items')}</th>
                    <th className="px-3 py-2.5 text-start font-semibold">{t('admin.total')}</th>
                    <th className="px-3 py-2.5 text-start font-semibold">{t('admin.paymentStatus')}</th>
                    <th className="px-3 py-2.5 text-start font-semibold">{t('admin.status')}</th>
                    <th className="px-4 py-2.5 text-end font-semibold">{t('admin.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((order) => (
                    <tr key={order.id} className="table-row">
                      <td className="px-4 py-3">
                        <Link
                          to={`/admin/orders/${order.id}`}
                          className="text-[11px] font-medium text-ink hover:text-accent-dark"
                        >
                          {order.id}
                        </Link>
                      </td>
                      <td className="px-3 py-3">
                        <p className="text-[11px] text-ink">{order.customerName}</p>
                        <p className="mt-0.5 text-[9px] text-muted">{order.customerEmail}</p>
                      </td>
                      <td className="px-3 py-3 text-[10px] text-muted">{formatDate(order.date, language)}</td>
                      <td className="px-3 py-3 text-[10px] text-muted">
                        {order.items.reduce((sum, item) => sum + item.quantity, 0)}
                      </td>
                      <td className="px-3 py-3 text-[11px] font-medium text-ink">
                        {formatCurrency(order.total, language)}
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge status={order.paymentStatus} dot={false} />
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end">
                          <Link
                            to={`/admin/orders/${order.id}`}
                            className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-sand hover:text-ink"
                            aria-label={t('admin.details')}
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-line/70 md:hidden">
              {visible.map((order) => (
                <Link
                  key={order.id}
                  to={`/admin/orders/${order.id}`}
                  className="block px-4 py-3.5 transition hover:bg-canvas/50"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[12px] font-medium text-ink">{order.id}</p>
                      <p className="mt-0.5 text-[10px] text-muted">
                        {order.customerName} · {formatDate(order.date, language)}
                      </p>
                    </div>
                    <StatusBadge status={order.status} />
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <p className="text-[10px] text-muted">
                      {t('common.items', { count: order.items.reduce((sum, item) => sum + item.quantity, 0) })}
                    </p>
                    <p className="text-[12px] font-medium text-ink">{formatCurrency(order.total, language)}</p>
                  </div>
                </Link>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3">
              <p className="text-[10px] text-muted">
                {t('shop.showing', { count: visible.length, total: filtered.length })}
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={page === 1}
                  className="grid h-8 w-8 place-items-center rounded-lg border border-line text-muted transition hover:border-ink hover:text-ink disabled:opacity-40"
                  aria-label={t('aria.previousImage')}
                >
                  <ChevronLeft className="h-3.5 w-3.5 rtl-flip" />
                </button>
                <span className="px-2 text-[10px] text-muted">
                  {page} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                  disabled={page === totalPages}
                  className="grid h-8 w-8 place-items-center rounded-lg border border-line text-muted transition hover:border-ink hover:text-ink disabled:opacity-40"
                  aria-label={t('aria.nextImage')}
                >
                  <ChevronRight className="h-3.5 w-3.5 rtl-flip" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
