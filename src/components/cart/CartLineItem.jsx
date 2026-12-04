import { Link } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useLanguage } from '../../contexts/LanguageContext'
import { useCart } from '../../contexts/CartContext'
import { formatCurrency, localize } from '../../utils'
import ImageWithFallback from '../common/ImageWithFallback'
import QuantitySelector from '../common/QuantitySelector'

export default function CartLineItem({ item, compact = false }) {
  const { language } = useLanguage()
  const { t } = useTranslation()
  const { updateQuantity, removeItem } = useCart()
  const maxQuantity = Math.max(1, Math.min(item.product.stock || 10, 10))

  return (
    <div className="flex gap-4 border-b border-line py-5 first:pt-0 last:border-0 last:pb-0 sm:gap-5">
      <Link
        to={`/product/${item.product.slug}`}
        className="relative block h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-sand sm:h-32 sm:w-28"
      >
        <ImageWithFallback
          src={item.product.images?.[0]}
          alt={localize(language, item.product.nameEn, item.product.nameAr)}
          className="h-full w-full object-cover"
        />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              to={`/product/${item.product.slug}`}
              className="line-clamp-1 text-sm font-medium text-ink transition hover:text-accent-dark"
            >
              {localize(language, item.product.nameEn, item.product.nameAr)}
            </Link>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
              <span>
                {t('common.size')}: {item.size === 'One Size' ? t('common.oneSize') : item.size}
              </span>
              <span className="inline-flex items-center gap-1.5">
                {t('common.color')}:
                <span
                  className="h-2.5 w-2.5 rounded-full border border-ink/10"
                  style={{ backgroundColor: item.colorHex }}
                />
                {localize(language, item.colorEn, item.colorAr)}
              </span>
            </div>
          </div>
          <p className="shrink-0 text-sm font-medium text-ink">
            {formatCurrency(item.product.price * item.quantity, language)}
          </p>
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div className="flex items-center gap-3">
            <QuantitySelector
              value={item.quantity}
              onChange={(quantity) => updateQuantity(item.key, quantity)}
              max={maxQuantity}
              compact
            />
            {item.quantity >= maxQuantity && (
              <span className="text-[10px] text-muted">
                {t('cart.stockLimit', { count: maxQuantity })}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => removeItem(item.key)}
            className="inline-flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.08em] text-muted transition hover:text-danger"
            aria-label={t('aria.removeItem')}
          >
            <Trash2 className="h-3.5 w-3.5" />
            {!compact && t('common.remove')}
          </button>
        </div>
      </div>
    </div>
  )
}
