import { Link } from 'react-router-dom'
import { ArrowRight, LockKeyhole } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useCart } from '../../contexts/CartContext'
import { useLanguage } from '../../contexts/LanguageContext'
import { formatCurrency } from '../../utils'

export default function OrderSummary({
  showItems = false,
  showCheckoutButton = false,
  compact = false,
  children,
}) {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const { items, subtotal, count } = useCart()

  return (
    <aside className="rounded-2xl border border-line bg-white p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-ink">
          {t('checkout.summary')}
        </h2>
        <span className="text-[11px] text-muted">{t('common.items', { count })}</span>
      </div>

      {showItems && (
        <div className="mt-5 max-h-64 space-y-4 overflow-y-auto border-b border-line pb-5 thin-scrollbar">
          {items.map((item) => (
            <div key={item.key} className="flex items-center gap-3">
              <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-sand">
                <img
                  src={item.product.images?.[0]}
                  alt=""
                  className="h-full w-full object-cover"
                />
                <span className="absolute -end-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[9px] font-semibold text-white">
                  {item.quantity}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-1 text-[12px] font-medium text-ink">
                  {language === 'ar' ? item.product.nameAr : item.product.nameEn}
                </p>
                <p className="mt-0.5 text-[10px] text-muted">
                  {item.size} · {language === 'ar' ? item.colorAr : item.colorEn}
                </p>
              </div>
              <p className="text-[12px] font-medium text-ink">
                {formatCurrency(item.product.price * item.quantity, language)}
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="mt-5 space-y-3 text-sm">
        <div className="flex items-center justify-between gap-4">
          <span className="text-muted">{t('cart.subtotal')}</span>
          <span className="font-medium text-ink">{formatCurrency(subtotal, language)}</span>
        </div>
        <div className="flex items-start justify-between gap-4">
          <span className="text-muted">{t('cart.shipping')}</span>
          <span className="text-end text-[12px] font-medium text-ink">
            {t('cart.shippingPending')}
          </span>
        </div>
        <div className="divider my-4" />
        <div className="flex items-end justify-between gap-4">
          <span className="text-sm font-medium text-ink">{t('cart.totalExcludingShipping')}</span>
          <span className="text-xl font-medium tracking-[-0.03em] text-ink">
            {formatCurrency(subtotal, language)}
          </span>
        </div>
        <p className="text-[10px] leading-5 text-muted">{t('cart.shippingNote')}</p>
      </div>

      {children}

      {showCheckoutButton && (
        <div className="mt-6 space-y-3">
          <Link to="/checkout" className="btn-primary w-full">
            {t('cart.checkout')}
            <ArrowRight className="h-4 w-4 rtl-flip" />
          </Link>
          <p className="flex items-center justify-center gap-1.5 text-[10px] text-muted">
            <LockKeyhole className="h-3 w-3" />
            {t('cart.secure')}
          </p>
        </div>
      )}

      {!compact && (
        <div className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-canvas px-3 py-3 text-[10px] text-muted">
          {t('cart.shippingPending')}
        </div>
      )}
    </aside>
  )
}
