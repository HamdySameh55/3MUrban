import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, LockKeyhole, ShoppingBag } from 'lucide-react'
import { useCart } from '../../contexts/CartContext'
import { useProducts } from '../../contexts/ProductsContext'
import Breadcrumbs from '../../components/common/Breadcrumbs'
import EmptyState from '../../components/common/EmptyState'
import CartLineItem from '../../components/cart/CartLineItem'
import OrderSummary from '../../components/cart/OrderSummary'

export default function CartPage() {
  const { t } = useTranslation()
  const { items, count, isEmpty } = useCart()
  const { loading } = useProducts()

  if (loading) {
    return (
      <div className="container-luxe py-10 sm:py-14">
        <div className="skeleton mb-8 h-8 w-52 rounded-full" />
        <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
          <div className="space-y-4">
            {Array.from({ length: 2 }).map((_, index) => (
              <div key={index} className="skeleton h-36 w-full rounded-2xl" />
            ))}
          </div>
          <div className="skeleton h-72 w-full rounded-2xl" />
        </div>
      </div>
    )
  }

  return (
    <div className="container-luxe py-7 sm:py-10">
      <Breadcrumbs
        items={[{ label: t('nav.home'), to: '/' }, { label: t('cart.title') }]}
        className="mb-7"
      />

      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-3">{t('cart.eyebrow')}</p>
          <h1 className="page-heading">{t('cart.title')}</h1>
        </div>
        {!isEmpty && (
          <p className="text-[11px] uppercase tracking-[0.12em] text-muted">
            {t('common.items', { count })}
          </p>
        )}
      </div>

      {isEmpty ? (
        <EmptyState
          icon={ShoppingBag}
          title={t('cart.empty')}
          body={t('cart.emptyBody')}
          actionLabel={t('cart.shopNow')}
          actionTo="/shop"
          className="rounded-2xl border border-dashed border-line bg-white/50"
        />
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1.55fr_1fr] xl:gap-12">
          <div>
            <div className="rounded-2xl border border-line bg-white px-5 py-2 sm:px-6">
              {items.map((item) => (
                <CartLineItem key={item.key} item={item} />
              ))}
            </div>

            <div className="mt-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted transition hover:text-ink"
                >
                  <ArrowLeft className="h-3.5 w-3.5 rtl-flip" />
                  {t('cart.continue')}
                </Link>
                <p className="inline-flex items-center gap-1.5 text-[10px] text-muted">
                  <LockKeyhole className="h-3 w-3" />
                  {t('cart.secure')}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:sticky lg:top-28 lg:self-start">
            <OrderSummary showCheckoutButton showItems={false} />
          </div>
        </div>
      )}
    </div>
  )
}
