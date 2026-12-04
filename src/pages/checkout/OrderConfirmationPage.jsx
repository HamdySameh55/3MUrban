import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowRight, Check, MapPin, Package, Truck } from 'lucide-react'
import { useOrders } from '../../contexts/OrdersContext'
import { useLanguage } from '../../contexts/LanguageContext'
import { formatCurrency, formatDate, localize } from '../../utils'
import EmptyState from '../../components/common/EmptyState'
import StatusBadge from '../../components/common/StatusBadge'
import ImageWithFallback from '../../components/common/ImageWithFallback'

export default function OrderConfirmationPage() {
  const { orderId } = useParams()
  const { t } = useTranslation()
  const { language } = useLanguage()
  const { getOrderById, loading } = useOrders()
  const order = getOrderById(orderId)

  if (loading) {
    return (
      <div className="container-luxe py-16">
        <div className="mx-auto max-w-2xl space-y-4">
          <div className="skeleton mx-auto h-16 w-16 rounded-full" />
          <div className="skeleton mx-auto h-8 w-64 rounded-full" />
          <div className="skeleton h-40 w-full rounded-2xl" />
        </div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="container-luxe py-16">
        <EmptyState
          icon={Package}
          title={t('checkout.notFoundTitle')}
          body={t('checkout.notFoundBody')}
          actionLabel={t('common.continueShopping')}
          actionTo="/shop"
        />
      </div>
    )
  }

  const paymentLabel =
    order.paymentMethod === 'cod'
      ? t('status.cod')
      : order.paymentMethod === 'applepay'
        ? t('status.applepay')
        : t('status.cardPayment')

  return (
    <div className="container-luxe py-10 sm:py-16">
      <div className="mx-auto max-w-3xl">
        <div className="text-center">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#E9F0EA] text-success">
            <Check className="h-7 w-7" strokeWidth={1.8} />
          </span>
          <p className="eyebrow mt-7">{t('checkout.successEyebrow')}</p>
          <h1 className="mt-3 text-3xl font-medium tracking-[-0.04em] text-ink sm:text-4xl">
            {t('checkout.successTitle')}
          </h1>
          <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-muted">
            {t('checkout.successBody', { id: order.id, email: order.customerEmail })}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <StatusBadge status={order.status} />
            <StatusBadge status={order.paymentStatus} />
            <span className="text-[10px] text-muted">{formatDate(order.date, language)}</span>
          </div>
        </div>

        <div className="mt-10 overflow-hidden rounded-2xl border border-line bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
            <div>
              <p className="text-[9px] uppercase tracking-[0.14em] text-muted">{t('checkout.orderNumber')}</p>
              <p className="mt-1 text-sm font-medium text-ink">{order.id}</p>
            </div>
            <Link
              to={`/account/orders/${order.id}`}
              className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-ink underline decoration-line underline-offset-4"
            >
              {t('checkout.viewOrder')}
              <ArrowRight className="h-3.5 w-3.5 rtl-flip" />
            </Link>
          </div>

          <div className="divide-y divide-line/70">
            {order.items.map((item, index) => (
              <div key={`${item.productId}-${index}`} className="flex items-center gap-4 px-5 py-4 sm:px-6">
                <ImageWithFallback
                  src={item.image}
                  alt={localize(language, item.nameEn, item.nameAr)}
                  className="h-16 w-14 shrink-0 rounded-lg object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-[13px] font-medium text-ink">
                    {localize(language, item.nameEn, item.nameAr)}
                  </p>
                  <p className="mt-1 text-[10px] text-muted">
                    {item.size} · {localize(language, item.colorEn, item.colorAr)} · ×{item.quantity}
                  </p>
                </div>
                <p className="text-[13px] font-medium text-ink">
                  {formatCurrency(item.price * item.quantity, language)}
                </p>
              </div>
            ))}
          </div>

          <div className="grid gap-6 border-t border-line bg-canvas/40 px-5 py-5 sm:grid-cols-2 sm:px-6">
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-muted">
                <MapPin className="h-3 w-3" />
                {t('checkout.deliveryInfoTitle')}
              </p>
              <p className="text-[12px] leading-6 text-ink">{order.shippingAddress?.line1}</p>
              {order.shippingAddress?.line2 && (
                <p className="text-[12px] leading-6 text-muted">{order.shippingAddress.line2}</p>
              )}
              <p className="text-[12px] leading-6 text-muted">
                {order.shippingAddress?.city}, {order.shippingAddress?.country}{' '}
                {order.shippingAddress?.postalCode}
              </p>
              {order.trackingNumber && (
                <p className="mt-2 inline-flex items-center gap-1.5 text-[10px] text-muted">
                  <Truck className="h-3 w-3" />
                  {t('account.trackingNumber')}: <span className="text-ink">{order.trackingNumber}</span>
                </p>
              )}
            </div>
            <div className="sm:text-end">
              <p className="mb-2 text-[9px] font-semibold uppercase tracking-[0.14em] text-muted">
                {t('account.payment')}
              </p>
              <p className="text-[12px] text-ink">{paymentLabel}</p>
              <div className="mt-3 space-y-1.5 text-[12px]">
                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <span className="text-muted">{t('cart.subtotal')}</span>
                  <span className="text-ink">{formatCurrency(order.subtotal, language)}</span>
                </div>
                <div className="flex items-start justify-between gap-4 sm:justify-end">
                  <span className="text-muted">{t('cart.shipping')}</span>
                  <span className="text-end text-ink">
                    {order.shippingConfirmed && order.shipping != null
                      ? formatCurrency(order.shipping, language)
                      : t('cart.shippingPending')}
                  </span>
                </div>
                <div className="flex items-end justify-between gap-4 border-t border-line pt-2 sm:justify-end">
                  <span className="font-medium text-ink">
                    {order.shippingConfirmed ? t('cart.total') : t('cart.totalExcludingShipping')}
                  </span>
                  <span className="text-base font-medium text-ink">
                    {order.shippingConfirmed && order.total != null
                      ? formatCurrency(order.total, language)
                      : formatCurrency(order.subtotal, language)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link to={`/account/orders/${order.id}`} className="btn-primary">
            {t('checkout.viewOrder')}
            <ArrowRight className="h-4 w-4 rtl-flip" />
          </Link>
          <Link to="/shop" className="btn-secondary">
            {t('checkout.continue')}
          </Link>
        </div>
      </div>
    </div>
  )
}
