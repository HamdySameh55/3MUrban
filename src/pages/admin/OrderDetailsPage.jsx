import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Check,
  Clock,
  CreditCard,
  Mail,
  MapPin,
  Package,
  Phone,
  Truck,
  X,
} from 'lucide-react'
import { useOrders } from '../../contexts/OrdersContext'
import { useLanguage } from '../../contexts/LanguageContext'
import { useToast } from '../../contexts/ToastContext'
import { cn, formatCurrency, formatDateTime, localize } from '../../utils'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import EmptyState from '../../components/common/EmptyState'
import StatusBadge from '../../components/common/StatusBadge'
import ImageWithFallback from '../../components/common/ImageWithFallback'
import ConfirmDialog from '../../components/common/ConfirmDialog'

const flow = ['pending', 'confirmed', 'processing', 'shipped', 'delivered']
const icons = { pending: Clock, confirmed: Check, processing: Package, shipped: Truck, delivered: Check }
const statusOptions = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']

export default function AdminOrderDetailsPage() {
  const { orderId } = useParams()
  const { t } = useTranslation()
  const { language } = useLanguage()
  const navigate = useNavigate()
  const { getOrderById, loading, updateOrderStatus, updateOrderShipping } = useOrders()
  const { addToast } = useToast()

  const order = getOrderById(orderId)
  const [status, setStatus] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [shippingInput, setShippingInput] = useState('')
  const [savingShipping, setSavingShipping] = useState(false)

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-8 w-48 rounded-lg" />
        <div className="skeleton h-28 w-full rounded-2xl" />
        <div className="skeleton h-72 w-full rounded-2xl" />
      </div>
    )
  }

  if (!order) {
    return (
      <EmptyState
        icon={Package}
        title={t('admin.notFound')}
        body={t('admin.notFoundBody')}
        actionLabel={t('admin.backToOrders')}
        actionTo="/admin/orders"
        className="admin-card py-16"
      />
    )
  }

  const activeIndex = flow.indexOf(order.status)
  const isCancelled = order.status === 'cancelled'
  const selected = status || order.status
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0)

  const paymentLabel =
    order.paymentMethod === 'cod'
      ? t('status.cod')
      : order.paymentMethod === 'applepay'
        ? t('status.applepay')
        : t('status.cardPayment')

  const applyStatus = async (nextStatus) => {
    if (!nextStatus || nextStatus === order.status) return
    setSaving(true)
    try {
      await updateOrderStatus(order.id, nextStatus)
      addToast(t('admin.statusUpdated'), 'success')
      setStatus('')
    } catch {
      addToast(t('common.somethingWentWrong'), 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleUpdate = () => {
    if (selected === 'cancelled' && order.status !== 'cancelled') {
      setConfirmCancel(true)
      return
    }
    applyStatus(selected)
  }

  const applyShipping = async () => {
    const amount = Number(shippingInput)
    if (!Number.isFinite(amount) || amount < 0) {
      addToast(t('admin.shippingInvalid'), 'error')
      return
    }
    setSavingShipping(true)
    try {
      await updateOrderShipping(order.id, amount)
      addToast(t('admin.shippingSaved'), 'success')
    } catch {
      addToast(t('common.somethingWentWrong'), 'error')
    } finally {
      setSavingShipping(false)
    }
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow={t('admin.orders')}
        title={t('admin.orderDetails', { id: order.id })}
        subtitle={`${t('admin.orderPlaced')} · ${formatDateTime(order.date, language)}`}
        backTo="/admin/orders"
        backLabel={t('admin.backToOrders')}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-line bg-white p-1">
              <select
                value={selected}
                onChange={(event) => setStatus(event.target.value)}
                className="h-8 rounded-lg border-0 bg-transparent px-2 text-[11px] text-ink outline-none"
                aria-label={t('admin.updateStatus')}
              >
                {statusOptions.map((option) => (
                  <option key={option} value={option}>
                    {t(`status.${option}`)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleUpdate}
                disabled={saving || selected === order.status}
                className="btn-primary btn-sm disabled:opacity-50"
              >
                {saving ? (
                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-r-transparent" />
                ) : (
                  t('admin.updateStatus')
                )}
              </button>
            </div>
          </div>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-4">
          <section className="admin-card">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-muted">
                  {t('admin.orderTimeline')}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <StatusBadge status={order.status} />
                  <StatusBadge status={order.paymentStatus} dot={false} />
                  {order.trackingNumber && (
                    <span className="rounded-full border border-line px-2.5 py-1 text-[10px] text-muted">
                      {t('admin.trackingNumber')}: {order.trackingNumber}
                    </span>
                  )}
                </div>
              </div>
              <p className="text-[10px] text-muted">
                {t('common.items', { count: itemCount })} · {formatCurrency(order.total, language)}
              </p>
            </div>

            {isCancelled ? (
              <div className="mt-5 flex items-start gap-3 rounded-xl bg-[#F7E9E7] px-4 py-3.5">
                <X className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                <div>
                  <p className="text-[12px] font-medium text-danger">{t('status.cancelled')}</p>
                  <p className="mt-1 text-[11px] leading-5 text-muted">{t('admin.cancelWarning')}</p>
                </div>
              </div>
            ) : (
              <div className="mt-6 grid gap-4 sm:grid-cols-4">
                {flow.map((step, index) => {
                  const Icon = icons[step]
                  const done = index < activeIndex
                  const current = index === activeIndex
                  return (
                    <div key={step} className="relative">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={cn(
                            'grid h-8 w-8 shrink-0 place-items-center rounded-full border transition',
                            done
                              ? 'border-success bg-success text-white'
                              : current
                                ? 'border-accent bg-accent text-white'
                                : 'border-line bg-white text-muted',
                          )}
                        >
                          {done ? <Check className="h-3.5 w-3.5" /> : <Icon className="h-3.5 w-3.5" />}
                        </span>
                        <span
                          className={cn(
                            'text-[10px] font-semibold uppercase tracking-[0.1em]',
                            done || current ? 'text-ink' : 'text-muted',
                          )}
                        >
                          {t(`status.${step}`)}
                        </span>
                      </div>
                      <p className="mt-2 text-[9px] uppercase tracking-[0.08em] text-muted">
                        {done ? t('admin.done') : current ? t('admin.current') : t('admin.upcoming')}
                      </p>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          <section className="admin-card p-0">
            <div className="border-b border-line px-5 py-4">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
                {t('admin.items')}
              </h3>
            </div>
            <div className="divide-y divide-line/70">
              {order.items.map((item, index) => (
                <div key={`${item.productId}-${index}`} className="flex items-center gap-4 px-5 py-4">
                  <ImageWithFallback
                    src={item.image}
                    alt={localize(language, item.nameEn, item.nameAr)}
                    className="h-16 w-14 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-[12px] font-medium text-ink">
                      {localize(language, item.nameEn, item.nameAr)}
                    </p>
                    <p className="mt-1 text-[10px] text-muted">
                      {t('common.size')}: {item.size} · {t('common.color')}:{' '}
                      {localize(language, item.colorEn, item.colorAr)}
                    </p>
                    <p className="mt-0.5 text-[10px] text-muted">
                      {formatCurrency(item.price, language)} × {item.quantity}
                    </p>
                  </div>
                  <p className="text-[12px] font-medium text-ink">
                    {formatCurrency(item.price * item.quantity, language)}
                  </p>
                </div>
              ))}
            </div>
            <div className="space-y-2 border-t border-line bg-canvas/40 px-5 py-4 text-[12px]">
              <div className="flex items-center justify-between gap-4">
                <span className="text-muted">{t('cart.subtotal')}</span>
                <span className="text-ink">{formatCurrency(order.subtotal, language)}</span>
              </div>
              <div className="flex items-start justify-between gap-4">
                <span className="text-muted">{t('cart.shipping')}</span>
                <span className="text-end text-ink">
                  {order.shippingConfirmed && order.shipping != null ? formatCurrency(order.shipping, language) : t('cart.shippingPending')}
                </span>
              </div>
              {order.discount > 0 && (
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted">{t('cart.discount')}</span>
                  <span className="text-success">−{formatCurrency(order.discount, language)}</span>
                </div>
              )}
              <div className="flex items-end justify-between gap-4 border-t border-line pt-2.5">
                <span className="font-medium text-ink">{order.shippingConfirmed ? t('cart.total') : t('cart.totalExcludingShipping')}</span>
                <span className="text-base font-medium text-ink">
                  {order.shippingConfirmed && order.total != null ? formatCurrency(order.total, language) : formatCurrency(order.subtotal, language)}
                </span>
              </div>
            </div>
          </section>
        </div>

        <div className="space-y-4">
          <section className="admin-card">
            <h3 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
              <Mail className="h-3.5 w-3.5 text-muted" />
              {t('admin.customerInfo')}
            </h3>
            <div className="mt-4 space-y-3 text-[12px]">
              <div>
                <p className="text-[9px] uppercase tracking-[0.12em] text-muted">{t('admin.name')}</p>
                <Link
                  to={`/admin/customers?q=${encodeURIComponent(order.customerEmail)}`}
                  className="mt-0.5 block font-medium text-ink hover:text-accent-dark"
                >
                  {order.customerName}
                </Link>
              </div>
              <div className="flex items-center gap-2 text-muted">
                <Mail className="h-3 w-3 shrink-0" />
                <span className="break-all">{order.customerEmail}</span>
              </div>
              <div className="flex items-center gap-2 text-muted">
                <Phone className="h-3 w-3 shrink-0" />
                <span>{t('checkout.whatsapp')}:</span>
                <span dir="ltr">{order.phone || '—'}</span>
              </div>
            </div>
          </section>

          <section className="admin-card">
            <h3 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
              <MapPin className="h-3.5 w-3.5 text-muted" />
              {t('admin.shippingAddress')}
            </h3>
            <div className="mt-3 text-[12px] leading-6 text-muted">
              <p className="font-medium text-ink">{order.customerName}</p>
              <p>{order.shippingAddress?.line1}</p>
              {order.shippingAddress?.line2 && <p>{order.shippingAddress.line2}</p>}
              <p>
                {order.shippingAddress?.governorate ? `${order.shippingAddress.governorate}, ` : ''}
                {order.shippingAddress?.city}, {order.shippingAddress?.country}{' '}
                {order.shippingAddress?.postalCode}
              </p>
            </div>
          </section>

          <section className="admin-card">
            <h3 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
              <CreditCard className="h-3.5 w-3.5 text-muted" />
              {t('admin.paymentInfo')}
            </h3>
            <div className="mt-4 space-y-3 text-[12px]">
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted">{t('admin.paymentMethod')}</span>
                <span className="text-ink">{paymentLabel}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted">{t('admin.paymentStatus')}</span>
                <StatusBadge status={order.paymentStatus} dot={false} />
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
                <span className="text-muted">{t('admin.total')}</span>
                <span className="font-medium text-ink">{formatCurrency(order.total, language)}</span>
              </div>
            </div>
          </section>

          <section className="admin-card">
            <h3 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
              <Truck className="h-3.5 w-3.5 text-muted" />
              {t('admin.shippingFee')}
            </h3>
            <p className="mt-2 text-[11px] leading-5 text-muted">
              {order.shippingConfirmed
                ? t('admin.shippingConfirmed', { amount: formatCurrency(order.shipping ?? 0, language) })
                : t('admin.shippingPendingNote')}
            </p>
            <div className="mt-3 flex items-center gap-2">
              <input
                type="number"
                min="0"
                step="0.01"
                value={shippingInput}
                onChange={(e) => setShippingInput(e.target.value)}
                placeholder={order.shippingConfirmed ? String(order.shipping ?? '') : '0.00'}
                className="h-9 flex-1 rounded-lg border border-line bg-white px-3 text-[12px] text-ink outline-none"
                aria-label={t('admin.shippingFee')}
              />
              <button type="button" onClick={applyShipping} disabled={savingShipping} className="btn-primary btn-sm disabled:opacity-50">
                {savingShipping ? <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-r-transparent" /> : t('admin.saveShipping')}
              </button>
            </div>
          </section>

          <button type="button" onClick={() => navigate('/admin/orders')} className="btn-secondary w-full">
            {t('admin.backToOrders')}
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        onConfirm={async () => {
          setConfirmCancel(false)
          await applyStatus('cancelled')
        }}
        title={t('admin.cancelOrder')}
        body={t('admin.cancelOrderConfirm')}
        confirmLabel={t('admin.cancelOrder')}
        loading={saving}
      />
    </div>
  )
}
