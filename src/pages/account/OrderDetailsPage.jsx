import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  ArrowLeft,
  Check,
  Clock,
  CreditCard,
  MapPin,
  Package,
  Truck,
  X,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useOrders } from '../../contexts/OrdersContext'
import { useLanguage } from '../../contexts/LanguageContext'
import { useToast } from '../../contexts/ToastContext'
import { cn, formatCurrency, formatDate, formatDateTime, localize } from '../../utils'
import EmptyState from '../../components/common/EmptyState'
import StatusBadge from '../../components/common/StatusBadge'
import ImageWithFallback from '../../components/common/ImageWithFallback'
import ConfirmDialog from '../../components/common/ConfirmDialog'

const flow = ['pending', 'processing', 'shipped', 'delivered']
const icons = { pending: Clock, processing: Package, shipped: Truck, delivered: Check }

export default function AccountOrderDetailsPage() {
  const { orderId } = useParams()
  const { t } = useTranslation()
  const { language } = useLanguage()
  const { user } = useAuth()
  const { getOrderById, loading, updateOrderStatus } = useOrders()
  const { addToast } = useToast()

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [cancelling, setCancelling] = useState(false)

  const order = getOrderById(orderId)
  const isOwner = order && order.customerEmail?.toLowerCase() === user.email?.toLowerCase()
  // Customers cannot cancel orders; only Admin can.
  const canCancel = false

  const handleCancel = async () => {
    setCancelling(true)
    try {
      await updateOrderStatus(order.id, 'cancelled')
      addToast(t('account.cancelSuccess'), 'success')
      setConfirmOpen(false)
    } catch {
      addToast(t('common.somethingWentWrong'), 'error')
    } finally {
      setCancelling(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-6 w-32 rounded-full" />
        <div className="skeleton h-28 w-full rounded-2xl" />
        <div className="skeleton h-64 w-full rounded-2xl" />
      </div>
    )
  }

  if (!order || !isOwner) {
    return (
      <EmptyState
        icon={Package}
        title={t('account.orderNotFound')}
        body={t('account.orderNotFoundBody')}
        actionLabel={t('account.backToOrders')}
        actionTo="/account/orders"
        className="rounded-2xl border border-dashed border-line bg-white/50"
      />
    )
  }

  const activeIndex = flow.indexOf(order.status)
  const isCancelled = order.status === 'cancelled'
  const paymentLabel =
    order.paymentMethod === 'cod'
      ? t('status.cod')
      : order.paymentMethod === 'applepay'
        ? t('status.applepay')
        : t('status.cardPayment')

  return (
    <div className="space-y-6">
      <Link
        to="/account/orders"
        className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted transition hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5 rtl-flip" />
        {t('account.backToOrders')}
      </Link>

      <div className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-medium tracking-[-0.03em] text-ink">{order.id}</h2>
            <StatusBadge status={order.status} />
            <StatusBadge status={order.paymentStatus} />
          </div>
          <p className="mt-2 text-[11px] text-muted">
            {t('account.orderPlaced')} · {formatDateTime(order.date, language)}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {order.trackingNumber && (
            <div className="text-end">
              <p className="text-[9px] uppercase tracking-[0.12em] text-muted">{t('account.trackingNumber')}</p>
              <p className="mt-1 text-[12px] font-medium text-ink">{order.trackingNumber}</p>
            </div>
          )}
          {canCancel && (
            <button type="button" className="btn-secondary btn-sm">{t('account.cancelOrder')}</button>
          )}
        </div>
      </div>

      <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
          {t('admin.orderTimeline')}
        </h3>

        {isCancelled ? (
          <div className="mt-5 flex items-start gap-3 rounded-xl bg-[#F7E9E7] px-4 py-3.5">
            <X className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
            <div>
              <p className="text-[12px] font-medium text-danger">{t('status.cancelled')}</p>
              <p className="mt-1 text-[11px] leading-5 text-muted">{t('account.statusHelp.cancelled')}</p>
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
                  <p className="mt-2 text-[10px] leading-5 text-muted">{t(`account.statusHelp.${step}`)}</p>
                </div>
              )
            })}
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section className="rounded-2xl border border-line bg-white">
          <div className="border-b border-line px-5 py-4">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
              {t('account.items')}
            </h3>
          </div>
          <div className="divide-y divide-line/70">
            {order.items.map((item, index) => (
              <div key={`${item.productId}-${index}`} className="flex items-center gap-4 px-5 py-4">
                <ImageWithFallback
                  src={item.image}
                  alt={localize(language, item.nameEn, item.nameAr)}
                  className="h-20 w-16 shrink-0 rounded-lg object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-[13px] font-medium text-ink">
                    {localize(language, item.nameEn, item.nameAr)}
                  </p>
                  <p className="mt-1 text-[10px] text-muted">
                    {t('common.size')}: {item.size} · {t('common.color')}:{' '}
                    {localize(language, item.colorEn, item.colorAr)}
                  </p>
                  <p className="mt-1 text-[10px] text-muted">
                    {t('common.quantity')}: {item.quantity}
                  </p>
                </div>
                <p className="text-[13px] font-medium text-ink">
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
            <div className="flex items-end justify-between gap-4 border-t border-line pt-2.5">
              <span className="font-medium text-ink">{order.shippingConfirmed ? t('cart.total') : t('cart.totalExcludingShipping')}</span>
              <span className="text-base font-medium text-ink">
                {order.shippingConfirmed && order.total != null ? formatCurrency(order.total, language) : formatCurrency(order.subtotal, language)}
              </span>
            </div>
          </div>
        </section>

        <div className="space-y-4">
          <section className="rounded-2xl border border-line bg-white p-5">
            <h3 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
              <MapPin className="h-3.5 w-3.5 text-muted" />
              {t('account.deliveryAddress')}
            </h3>
            <div className="mt-3 text-[12px] leading-6 text-ink">
              <p className="font-medium">{order.customerName}</p>
              <p className="text-muted">{order.shippingAddress?.line1}</p>
              {order.shippingAddress?.line2 && <p className="text-muted">{order.shippingAddress.line2}</p>}
              <p className="text-muted">
                {order.shippingAddress?.city}, {order.shippingAddress?.country}{' '}
                {order.shippingAddress?.postalCode}
              </p>
              <p className="mt-2 text-[11px] text-muted">{order.phone}</p>
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-white p-5">
            <h3 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
              <CreditCard className="h-3.5 w-3.5 text-muted" />
              {t('account.payment')}
            </h3>
            <div className="mt-3 flex items-center justify-between gap-3 text-[12px]">
              <span className="text-ink">{paymentLabel}</span>
              <StatusBadge status={order.paymentStatus} dot={false} />
            </div>
            <p className="mt-2 text-[10px] text-muted">
              {t('account.itemCount', { count: order.items.reduce((sum, item) => sum + item.quantity, 0) })}
            </p>
          </section>

          <Link to="/shop" className="btn-secondary w-full">
            {t('account.continueShopping')}
          </Link>
        </div>
      </div>

      {/* Customer self-cancellation removed; only Admin can cancel. */}
    </div>
  )
}
