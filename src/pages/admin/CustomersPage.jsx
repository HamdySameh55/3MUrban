import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Mail, MapPin, Phone, Search, UserPlus, Users, Wallet, X } from 'lucide-react'
import { useCustomers } from '../../hooks/useCustomers'
import { useOrders } from '../../contexts/OrdersContext'
import { useLanguage } from '../../contexts/LanguageContext'
import { cn, formatCurrency, formatDate, getInitials } from '../../utils'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import EmptyState from '../../components/common/EmptyState'
import StatusBadge from '../../components/common/StatusBadge'
import Modal from '../../components/common/Modal'
import { Link } from 'react-router-dom'

export default function AdminCustomersPage() {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const [params, setParams] = useSearchParams()
  const { customers, loading } = useCustomers()
  const { orders } = useOrders()

  const [search, setSearch] = useState(params.get('q') || '')
  const [status, setStatus] = useState('all')
  const [selected, setSelected] = useState(null)

  const enriched = useMemo(
    () =>
      customers.map((customer) => {
        const customerOrders = orders.filter(
          (order) => order.customerEmail?.toLowerCase() === customer.email?.toLowerCase(),
        )
        const spent = customerOrders
          .filter((order) => order.status !== 'cancelled')
          .reduce((sum, order) => sum + order.total, 0)
        const lastOrder = [...customerOrders].sort((a, b) => new Date(b.date) - new Date(a.date))[0]
        return { ...customer, orders: customerOrders, spent, lastOrder }
      }),
    [customers, orders],
  )

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return enriched.filter((customer) => {
      if (query) {
        const haystack = [customer.name, customer.email, customer.phone, customer.city, customer.country]
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(query)) return false
      }
      if (status !== 'all' && customer.status !== status) return false
      return true
    })
  }, [enriched, search, status])

  const activeCount = enriched.filter((customer) => customer.status === 'active').length
  const totalSpent = enriched.reduce((sum, customer) => sum + customer.spent, 0)
  const returning = enriched.filter((customer) => customer.orders.length > 1).length

  const handleSearch = (value) => {
    setSearch(value)
    if (value) setParams({ q: value }, { replace: true })
    else setParams({}, { replace: true })
  }

  const stats = [
    { label: t('admin.customersCount'), value: enriched.length, Icon: Users },
    { label: t('status.active'), value: activeCount, Icon: UserPlus },
    { label: t('admin.returning'), value: returning, Icon: UserPlus },
    { label: t('admin.totalSpent'), value: formatCurrency(totalSpent, language), Icon: Wallet },
  ]

  return (
    <div>
      <AdminPageHeader
        eyebrow={t('admin.manage')}
        title={t('admin.customers')}
        subtitle={t('admin.customerSince')}
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, Icon }) => (
          <div key={label} className="admin-card flex items-center justify-between py-3.5">
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-muted">{label}</p>
              <p className="mt-1.5 text-lg font-medium tracking-[-0.03em] text-ink">{value}</p>
            </div>
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-sand text-muted">
              <Icon className="h-4 w-4" strokeWidth={1.6} />
            </span>
          </div>
        ))}
      </div>

      <div className="admin-card p-0">
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              value={search}
              onChange={(event) => handleSearch(event.target.value)}
              placeholder={t('admin.searchCustomers')}
              className="admin-input ps-9"
              aria-label={t('admin.searchCustomers')}
            />
            {search && (
              <button
                type="button"
                onClick={() => handleSearch('')}
                className="absolute end-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted hover:text-ink"
                aria-label={t('common.clear')}
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="admin-input sm:w-40"
            aria-label={t('admin.status')}
          >
            <option value="all">{t('admin.allStatuses')}</option>
            <option value="active">{t('status.active')}</option>
            <option value="inactive">{t('status.inactive')}</option>
          </select>
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="skeleton h-12 w-full rounded-lg" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Users}
            title={t('admin.noCustomers')}
            body={t('admin.noProductsBody')}
            className="py-16"
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[800px]">
                <thead className="table-header">
                  <tr>
                    <th className="px-4 py-2.5 text-start font-semibold">{t('admin.customer')}</th>
                    <th className="px-3 py-2.5 text-start font-semibold">{t('admin.phone')}</th>
                    <th className="px-3 py-2.5 text-start font-semibold">{t('admin.ordersCountLabel')}</th>
                    <th className="px-3 py-2.5 text-start font-semibold">{t('admin.spent')}</th>
                    <th className="px-3 py-2.5 text-start font-semibold">{t('admin.lastOrder')}</th>
                    <th className="px-3 py-2.5 text-start font-semibold">{t('admin.status')}</th>
                    <th className="px-4 py-2.5 text-end font-semibold">{t('admin.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((customer) => (
                    <tr key={customer.id} className="table-row">
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => setSelected(customer)}
                          className="flex items-center gap-3 text-start"
                        >
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sand text-[10px] font-medium text-ink">
                            {getInitials(customer.name)}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-[12px] font-medium text-ink">
                              {customer.name}
                            </span>
                            <span className="mt-0.5 block truncate text-[9px] text-muted">{customer.email}</span>
                          </span>
                        </button>
                      </td>
                      <td className="px-3 py-3 text-[10px] text-muted" dir="ltr">
                        {customer.phone || '—'}
                      </td>
                      <td className="px-3 py-3 text-[11px] text-ink">{customer.orders.length}</td>
                      <td className="px-3 py-3 text-[11px] font-medium text-ink">
                        {formatCurrency(customer.spent, language)}
                      </td>
                      <td className="px-3 py-3 text-[10px] text-muted">
                        {customer.lastOrder ? formatDate(customer.lastOrder.date, language) : '—'}
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge status={customer.status || 'active'} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => setSelected(customer)}
                            className="rounded-lg border border-line px-2.5 py-1.5 text-[9px] font-medium uppercase tracking-[0.08em] text-muted transition hover:border-ink hover:text-ink"
                          >
                            {t('admin.details')}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-line/70 md:hidden">
              {filtered.map((customer) => (
                <button
                  key={customer.id}
                  type="button"
                  onClick={() => setSelected(customer)}
                  className="flex w-full items-center gap-3 px-4 py-3.5 text-start transition hover:bg-canvas/50"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sand text-[11px] font-medium text-ink">
                    {getInitials(customer.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-medium text-ink">{customer.name}</p>
                    <p className="mt-0.5 truncate text-[10px] text-muted">{customer.email}</p>
                    <p className="mt-1 text-[10px] text-muted">
                      {t('common.items', { count: customer.orders.length })} ·{' '}
                      {formatCurrency(customer.spent, language)}
                    </p>
                  </div>
                  <StatusBadge status={customer.status || 'active'} />
                </button>
              ))}
            </div>

            <div className="border-t border-line px-4 py-3">
              <p className="text-[10px] text-muted">
                {t('shop.showing', { count: filtered.length, total: enriched.length })}
              </p>
            </div>
          </>
        )}
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name}
        size="lg"
        footer={
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" className="btn-secondary btn-sm" onClick={() => setSelected(null)}>
              {t('admin.close')}
            </button>
            {selected && (
              <Link
                to={`/admin/orders?customer=${encodeURIComponent(selected.email)}`}
                className="btn-primary btn-sm"
                onClick={() => setSelected(null)}
              >
                {t('admin.viewOrders')}
              </Link>
            )}
          </div>
        }
      >
        {selected && (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <span className="grid h-14 w-14 place-items-center rounded-full bg-sand text-sm font-medium text-ink">
                {getInitials(selected.name)}
              </span>
              <div>
                <p className="text-[10px] uppercase tracking-[0.12em] text-muted">{t('admin.customerSince')}</p>
                <p className="mt-1 text-[13px] text-ink">{formatDate(selected.joined, language)}</p>
              </div>
              <StatusBadge status={selected.status || 'active'} className="ms-auto" />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { label: t('admin.ordersCountLabel'), value: selected.orders.length },
                { label: t('admin.totalSpent'), value: formatCurrency(selected.spent, language) },
                {
                  label: t('admin.lastOrder'),
                  value: selected.lastOrder ? formatDate(selected.lastOrder.date, language) : '—',
                },
              ].map((stat) => (
                <div key={stat.label} className="rounded-xl border border-line bg-canvas/40 px-3.5 py-3">
                  <p className="text-[9px] uppercase tracking-[0.1em] text-muted">{stat.label}</p>
                  <p className="mt-1.5 text-[12px] font-medium text-ink">{stat.value}</p>
                </div>
              ))}
            </div>

            <div className="space-y-2.5 text-[12px]">
              <div className="flex items-center gap-2.5 text-muted">
                <Mail className="h-3.5 w-3.5 shrink-0" />
                <span className="break-all">{selected.email}</span>
              </div>
              <div className="flex items-center gap-2.5 text-muted">
                <Phone className="h-3.5 w-3.5 shrink-0" />
                <span dir="ltr">{selected.phone || '—'}</span>
              </div>
              <div className="flex items-start gap-2.5 text-muted">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  {selected.address || '—'}
                  {selected.city && (
                    <>
                      <br />
                      {selected.city}, {selected.country} {selected.postalCode}
                    </>
                  )}
                </span>
              </div>
            </div>

            <div>
              <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink">
                {t('admin.recentOrders')}
              </p>
              {selected.orders.length === 0 ? (
                <p className={cn('rounded-xl bg-canvas/60 px-4 py-6 text-center text-[11px] text-muted')}>
                  {t('admin.noOrders')}
                </p>
              ) : (
                <div className="divide-y divide-line/70 overflow-hidden rounded-xl border border-line">
                  {selected.orders.slice(0, 5).map((order) => (
                    <Link
                      key={order.id}
                      to={`/admin/orders/${order.id}`}
                      onClick={() => setSelected(null)}
                      className="flex items-center justify-between gap-3 px-3.5 py-3 transition hover:bg-canvas/50"
                    >
                      <div>
                        <p className="text-[11px] font-medium text-ink">{order.id}</p>
                        <p className="mt-0.5 text-[9px] text-muted">{formatDate(order.date, language)}</p>
                      </div>
                      <StatusBadge status={order.status} />
                      <p className="text-[11px] font-medium text-ink">{formatCurrency(order.total, language)}</p>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
