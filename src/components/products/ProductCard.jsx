import { Link } from 'react-router-dom'
import { Heart, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useLanguage } from '../../contexts/LanguageContext'
import { useProducts } from '../../contexts/ProductsContext'
import { useCart } from '../../contexts/CartContext'
import { useWishlist } from '../../contexts/WishlistContext'
import { cn, localize } from '../../utils'
import Price from '../common/Price'
import ImageWithFallback from '../common/ImageWithFallback'
import RatingStars from '../common/RatingStars'

export default function ProductCard({ product, className, compact = false }) {
  const { language } = useLanguage()
  const { t } = useTranslation()
  const { getCategory } = useProducts()
  const { addItem } = useCart()
  const { isWishlisted, toggleWishlist } = useWishlist()
  const category = getCategory(product.category)
  const saved = isWishlisted(product.id)
  const soldOut = product.stock <= 0

  const handleQuickAdd = () => {
    addItem(product, {
      size: product.sizes?.[0],
      color: product.colors?.[0],
      quantity: 1,
    })
  }

  return (
    <article className={cn('group relative flex flex-col', className)}>
      <div className="relative overflow-hidden rounded-2xl bg-sand">
        <Link to={`/product/${product.slug}`} className="block" aria-label={localize(language, product.nameEn, product.nameAr)}>
          <div className={cn('relative w-full overflow-hidden', compact ? 'aspect-[4/5]' : 'aspect-[3/4]')}>
            <ImageWithFallback
              src={product.images?.[0]}
              alt={localize(language, product.nameEn, product.nameAr)}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.035]"
            />
            {product.images?.[1] && (
              <ImageWithFallback
                src={product.images[1]}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
              />
            )}
            <div className="absolute inset-0 bg-ink/0 transition-colors duration-500 group-hover:bg-ink/5" />
          </div>
        </Link>

        <div className="absolute start-3 top-3 flex flex-col items-start gap-1.5">
          {soldOut ? (
            <span className="badge-light">{t('common.soldOut')}</span>
          ) : (
            <>
              {product.isNew && <span className="badge-dark">{t('common.new')}</span>}
              {product.isBestSeller && <span className="badge-accent">{t('common.bestSeller')}</span>}
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          className={cn(
            'absolute end-3 top-3 grid h-9 w-9 place-items-center rounded-full border shadow-sm backdrop-blur transition-all duration-300',
            saved
              ? 'border-accent bg-accent text-white'
              : 'border-white/60 bg-white/85 text-ink hover:bg-white',
          )}
          aria-label={saved ? t('aria.removeWishlist') : t('aria.wishlist')}
        >
          <Heart className={cn('h-4 w-4', saved && 'fill-current')} strokeWidth={1.7} />
        </button>

        {!soldOut && (
          <div className="absolute inset-x-3 bottom-3 translate-y-3 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 focus-within:translate-y-0 focus-within:opacity-100">
            <button
              type="button"
              onClick={handleQuickAdd}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-white/95 px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink shadow-card backdrop-blur transition hover:bg-ink hover:text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              {t('common.quickAdd')}
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col pt-4">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted">
            {category ? localize(language, category.nameEn, category.nameAr) : ''}
          </span>
          <RatingStars rating={product.rating} count={compact ? undefined : product.reviewsCount} />
        </div>
        <Link
          to={`/product/${product.slug}`}
          className="line-clamp-1 text-[15px] font-medium tracking-[-0.015em] text-ink transition-colors hover:text-accent-dark"
        >
          {localize(language, product.nameEn, product.nameAr)}
        </Link>
        <div className="mt-2 flex items-center justify-between gap-2">
          <Price price={product.price} compareAtPrice={product.compareAtPrice} size="sm" />
          <div className="flex items-center gap-1">
            {product.colors?.slice(0, 3).map((color) => (
              <span
                key={color.hex}
                className="h-2.5 w-2.5 rounded-full border border-ink/10"
                style={{ backgroundColor: color.hex }}
                title={localize(language, color.nameEn, color.nameAr)}
              />
            ))}
            {product.colors?.length > 3 && (
              <span className="text-[9px] text-muted">+{product.colors.length - 3}</span>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}
