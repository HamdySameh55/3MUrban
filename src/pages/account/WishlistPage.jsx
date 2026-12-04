import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Heart } from 'lucide-react'
import { useWishlist } from '../../contexts/WishlistContext'
import { useProducts } from '../../contexts/ProductsContext'
import EmptyState from '../../components/common/EmptyState'
import ProductCard from '../../components/products/ProductCard'
import { ProductCardSkeleton } from '../../components/products/ProductGrid'

export default function WishlistPage() {
  const { t } = useTranslation()
  const { ids, count } = useWishlist()
  const { products, loading } = useProducts()

  const saved = useMemo(
    () => ids.map((id) => products.find((product) => product.id === id)).filter(Boolean),
    [ids, products],
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-medium tracking-[-0.03em] text-ink">{t('account.wishlistTitle')}</h2>
          <p className="mt-1.5 text-[12px] text-muted">{t('account.wishlistSubtitle')}</p>
        </div>
        {count > 0 && (
          <p className="text-[10px] uppercase tracking-[0.12em] text-muted">
            {t('common.items', { count })}
          </p>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <ProductCardSkeleton key={index} />
          ))}
        </div>
      ) : saved.length === 0 ? (
        <EmptyState
          icon={Heart}
          title={t('account.noWishlist')}
          body={t('account.noWishlistBody')}
          actionLabel={t('account.browse')}
          actionTo="/shop"
          className="rounded-2xl border border-dashed border-line bg-white/50"
        />
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-3">
          {saved.map((product) => (
            <ProductCard key={product.id} product={product} compact />
          ))}
        </div>
      )}
    </div>
  )
}
