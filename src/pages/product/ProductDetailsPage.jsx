import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Heart,
  Minus,
  Plus,
  Ruler,
  Share2,
  ShieldCheck,
  Truck,
  RefreshCw,
} from 'lucide-react'
import { useProducts } from '../../contexts/ProductsContext'
import { useLanguage } from '../../contexts/LanguageContext'
import { useCart } from '../../contexts/CartContext'
import { useWishlist } from '../../contexts/WishlistContext'
import { useToast } from '../../contexts/ToastContext'
import { cn, formatCurrency, getSalePercent, localize } from '../../utils'
import { productService } from '../../services/productService'
import Breadcrumbs from '../../components/common/Breadcrumbs'
import RatingStars from '../../components/common/RatingStars'
import ProductGallery from '../../components/products/ProductGallery'
import ProductCard from '../../components/products/ProductCard'
import SizeGuideModal from '../../components/products/SizeGuideModal'
import ReviewSummary from '../../components/products/ReviewSummary'
import { ProductCardSkeleton } from '../../components/products/ProductGrid'

function Accordion({ title, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="border-b border-line">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center justify-between gap-4 py-4 text-start"
        aria-expanded={open}
      >
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink">{title}</span>
        <ChevronDown className={cn('h-4 w-4 shrink-0 text-muted transition-transform', open && 'rotate-180')} />
      </button>
      {open && <div className="pb-5 text-[13px] leading-7 text-muted">{children}</div>}
    </div>
  )
}

export default function ProductDetailsPage() {
  const { slug } = useParams()
  const { t } = useTranslation()
  const { language } = useLanguage()
  const { products, loading, error, refresh, getCategory } = useProducts()
  const { addItem } = useCart()
  const { isWishlisted, toggleWishlist } = useWishlist()
  const { addToast } = useToast()

  const listedProduct = useMemo(() => products.find((item) => item.slug === slug), [products, slug])
  const [detailedProduct, setDetailedProduct] = useState(null)
  const product =
    detailedProduct && detailedProduct.slug === slug ? detailedProduct : listedProduct
  const category = product ? getCategory(product.category) : null

  useEffect(() => {
    let active = true
    setDetailedProduct(null)
    productService
      .getBySlug(slug)
      .then((data) => {
        if (active) setDetailedProduct(data)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [slug])

  const [size, setSize] = useState(null)
  const [colorName, setColorName] = useState(null)
  const [quantity, setQuantity] = useState(1)
  const [errorMessage, setErrorMessage] = useState('')
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false)
  const [added, setAdded] = useState(false)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    setSize(null)
    setColorName(null)
    setQuantity(1)
    setErrorMessage('')
    setAdded(false)
  }, [slug])

  const selectedColor = product?.colors?.find((color) => color.nameEn === colorName)
  const maxQuantity = Math.max(1, Math.min(product?.stock || 1, 10))
  const saved = product ? isWishlisted(product.id) : false
  const salePercent = product ? getSalePercent(product.price, product.compareAtPrice) : null

  const related = useMemo(() => {
    if (!product) return []
    return products
      .filter((item) => item.category === product.category && item.id !== product.id)
      .slice(0, 4)
  }, [products, product])

  const handleAddToCart = () => {
    setErrorMessage('')
    if (!size || !selectedColor) {
      setErrorMessage(t('product.selectOptions'))
      return
    }
    addItem(product, { size, color: selectedColor, quantity })
    setAdded(true)
    addToast(t('product.added'), 'success')
    window.setTimeout(() => setAdded(false), 2200)
  }

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      addToast(t('product.linkCopied'), 'success')
    } catch {
      addToast(t('toast.linkCopied'), 'info')
    }
  }

  if (loading) {
    return (
      <div className="container-luxe py-10">
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="skeleton aspect-[4/5] w-full rounded-2xl" />
          <div className="space-y-4 pt-6">
            <div className="skeleton h-3 w-1/4 rounded-full" />
            <div className="skeleton h-9 w-3/4 rounded-full" />
            <div className="skeleton h-5 w-1/3 rounded-full" />
            <div className="skeleton h-24 w-full rounded-xl" />
            <div className="skeleton h-12 w-full rounded-full" />
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container-luxe py-24 text-center">
        <p className="text-lg text-ink">{t('common.somethingWentWrong')}</p>
        <button type="button" onClick={refresh} className="btn-secondary mt-6">
          <RefreshCw className="h-4 w-4" />
          {t('common.tryAgain')}
        </button>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="container-luxe py-20">
        <div className="mx-auto max-w-md rounded-2xl border border-line bg-white px-6 py-16 text-center">
          <h1 className="text-2xl font-medium tracking-[-0.03em] text-ink">{t('product.notFound')}</h1>
          <p className="mt-3 text-sm leading-7 text-muted">{t('product.notFoundBody')}</p>
          <Link to="/shop" className="btn-primary mt-7">
            <ArrowLeft className="h-4 w-4 rtl-flip" />
            {t('product.backToShop')}
          </Link>
        </div>
      </div>
    )
  }

  const name = localize(language, product.nameEn, product.nameAr)
  const description = localize(language, product.descriptionEn, product.descriptionAr)
  const material = localize(language, product.materialEn, product.materialAr)
  const stockLabel =
    product.stock <= 0
      ? t('common.outOfStock')
      : product.stock < 15
        ? t('product.lowStock', { count: product.stock })
        : t('product.inStock')

  return (
    <div className="container-luxe py-7 sm:py-10">
      <Breadcrumbs
        items={[
          { label: t('product.home'), to: '/' },
          { label: t('product.shop'), to: '/shop' },
          ...(category
            ? [
                {
                  label: localize(language, category.nameEn, category.nameAr),
                  to: `/categories/${category.slug}`,
                },
              ]
            : []),
          { label: name },
        ]}
        className="mb-7"
      />

      <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 xl:gap-20">
        <ProductGallery product={product} />

        <div className="lg:sticky lg:top-28 lg:self-start">
          <div className="flex items-center justify-between gap-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-accent">
              {category ? localize(language, category.nameEn, category.nameAr) : ''}
            </p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                className={cn(
                  'grid h-10 w-10 place-items-center rounded-full border transition',
                  saved
                    ? 'border-accent bg-accent text-white'
                    : 'border-line text-muted hover:border-ink hover:text-ink',
                )}
                aria-label={saved ? t('aria.removeWishlist') : t('aria.wishlist')}
              >
                <Heart className={cn('h-4 w-4', saved && 'fill-current')} />
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="grid h-10 w-10 place-items-center rounded-full border border-line text-muted transition hover:border-ink hover:text-ink"
                aria-label={t('product.share')}
              >
                <Share2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          <h1 className="mt-3 text-3xl font-medium leading-[1.12] tracking-[-0.04em] text-ink sm:text-4xl">
            {name}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-medium tracking-[-0.02em] text-ink">
                {formatCurrency(product.price, language)}
              </span>
              {product.compareAtPrice > product.price && (
                <>
                  <span className="text-sm text-muted line-through">
                    {formatCurrency(product.compareAtPrice, language)}
                  </span>
                  {salePercent && (
                    <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-danger">
                      −{salePercent}%
                    </span>
                  )}
                </>
              )}
            </div>
            <RatingStars rating={product.rating} count={product.reviewsCount} showValue />
          </div>

          <p className="mt-5 text-[13px] leading-7 text-muted sm:text-sm">{description}</p>

          <div className="mt-6">
            <div className="mb-2.5 flex items-center justify-between gap-3">
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink">
                {t('common.color')}
                {selectedColor && (
                  <span className="ms-2 font-normal normal-case tracking-normal text-muted">
                    {localize(language, selectedColor.nameEn, selectedColor.nameAr)}
                  </span>
                )}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {product.colors?.map((color) => {
                const active = colorName === color.nameEn
                return (
                  <button
                    key={color.nameEn}
                    type="button"
                    onClick={() => {
                      setColorName(color.nameEn)
                      setErrorMessage('')
                    }}
                    className={cn(
                      'relative grid h-9 w-9 place-items-center rounded-full ring-offset-2 ring-offset-canvas transition',
                      active ? 'ring-1 ring-ink' : 'ring-1 ring-transparent hover:ring-line',
                    )}
                    aria-label={localize(language, color.nameEn, color.nameAr)}
                    aria-pressed={active}
                    title={localize(language, color.nameEn, color.nameAr)}
                  >
                    <span
                      className="h-6 w-6 rounded-full border border-ink/10"
                      style={{ backgroundColor: color.hex }}
                    />
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mt-6">
            <div className="mb-2.5 flex items-center justify-between gap-3">
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink">
                {t('common.size')}
                {size && <span className="ms-2 font-normal normal-case tracking-normal text-muted">{size}</span>}
              </span>
              {product.sizeChartEnabled && Array.isArray(product.sizeMeasurements) && product.sizeMeasurements.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="inline-flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.08em] text-muted underline decoration-line underline-offset-4 transition hover:text-ink"
                >
                  <Ruler className="h-3.5 w-3.5" />
                  {t('product.sizeGuide')}
                </button>
              ) : (
                <span className="text-[10px] text-muted">{t('product.measurementsUnavailable')}</span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {product.sizes?.map((item) => {
                const active = size === item
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      setSize(item)
                      setErrorMessage('')
                    }}
                    className={cn(
                      'min-w-[52px] rounded-lg border px-3 py-2.5 text-[11px] font-medium transition',
                      active
                        ? 'border-ink bg-ink text-white'
                        : 'border-line bg-white text-ink hover:border-ink',
                    )}
                    aria-pressed={active}
                  >
                    {item === 'One Size' ? t('common.oneSize') : item}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="inline-flex h-12 w-fit items-center rounded-full border border-line bg-white">
              <button
                type="button"
                onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                disabled={quantity <= 1}
                className="grid h-12 w-12 place-items-center rounded-full text-ink transition hover:bg-sand disabled:opacity-30"
                aria-label={t('aria.decreaseQuantity')}
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-8 text-center text-sm font-medium tabular-nums">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((current) => Math.min(maxQuantity, current + 1))}
                disabled={quantity >= maxQuantity}
                className="grid h-12 w-12 place-items-center rounded-full text-ink transition hover:bg-sand disabled:opacity-30"
                aria-label={t('aria.increaseQuantity')}
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={product.stock <= 0}
              className={cn('btn-primary h-12 flex-1', added && 'bg-success hover:bg-success')}
            >
              {added ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {product.stock <= 0 ? t('common.soldOut') : added ? t('common.justAdded') : t('common.addToCart')}
            </button>
          </div>

          {errorMessage && (
            <p className="mt-2.5 text-[11px] text-danger" role="alert">
              {errorMessage}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  product.stock <= 0 ? 'bg-danger' : product.stock < 15 ? 'bg-[#B08D3C]' : 'bg-success',
                )}
              />
              {stockLabel}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Truck className="h-3.5 w-3.5" />
              {t('product.freeReturns')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5" />
              {t('common.secure')}
            </span>
          </div>

          <div className="mt-8">
            <Accordion title={t('product.detailsTitle')} defaultOpen>
              <p>{description}</p>
              <ul className="mt-3 space-y-1.5">
                <li className="flex items-start gap-2">
                  <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-accent" />
                  {t('product.fit')}: {language === 'ar' ? 'قصة عصرية مريحة' : 'Modern relaxed fit'}
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-accent" />
                  {language === 'ar' ? 'ألوان محايدة تتجاوز الموسم' : 'Season-spanning neutral palette'}
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-accent" />
                  {language === 'ar' ? 'صُنع بكميات مدروسة' : 'Made in considered quantities'}
                </li>
              </ul>
            </Accordion>
            <Accordion title={t('product.careTitle')}>
              <p>{material}</p>
            </Accordion>
            <Accordion title={t('product.deliveryTitle')}>
              <p>{t('product.shippingBody')}</p>
            </Accordion>
          </div>
        </div>
      </div>

      <section className="mt-16 border-t border-line pt-12 sm:mt-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow mb-2">{t('product.reviewsTitle')}</p>
            <h2 className="text-2xl font-medium tracking-[-0.03em] text-ink sm:text-3xl">
              {t('product.ratingSummary', { rating: product.rating })}
            </h2>
          </div>
        </div>
        <ReviewSummary product={product} />
      </section>

      {related.length > 0 && (
        <section className="mt-16 border-t border-line pt-12 sm:mt-20">
          <div className="mb-8">
            <p className="eyebrow mb-2">{t('product.related')}</p>
            <h2 className="text-2xl font-medium tracking-[-0.03em] text-ink sm:text-3xl">
              {category ? localize(language, category.nameEn, category.nameAr) : t('nav.shop')}
            </h2>
          </div>
          {loading ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <ProductCardSkeleton key={index} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          )}
        </section>
      )}

      <SizeGuideModal
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        measurements={product.sizeMeasurements || []}
      />
    </div>
  )
}
