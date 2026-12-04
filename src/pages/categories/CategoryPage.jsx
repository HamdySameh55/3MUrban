import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ChevronDown, PackageSearch } from 'lucide-react'
import { useProducts } from '../../contexts/ProductsContext'
import { useLanguage } from '../../contexts/LanguageContext'
import { cn, localize } from '../../utils'
import Breadcrumbs from '../../components/common/Breadcrumbs'
import EmptyState from '../../components/common/EmptyState'
import ProductCard from '../../components/products/ProductCard'
import { ProductCardSkeleton } from '../../components/products/ProductGrid'

export default function CategoryPage() {
  const { slug } = useParams()
  const { t } = useTranslation()
  const { language } = useLanguage()
  const { products, categories, loading } = useProducts()
  const [sort, setSort] = useState('newest')
  const [size, setSize] = useState(null)

  const category = categories.find((item) => item.slug === slug || item.id === slug)
  const categoryProducts = useMemo(
    () => products.filter((product) => product.category === category?.id),
    [products, category],
  )

  const sizes = useMemo(
    () => [...new Set(categoryProducts.flatMap((product) => product.sizes || []))],
    [categoryProducts],
  )

  const visible = useMemo(() => {
    const filtered = size
      ? categoryProducts.filter((product) => product.sizes?.includes(size))
      : categoryProducts
    return [...filtered].sort((a, b) => {
      if (sort === 'price-low') return a.price - b.price
      if (sort === 'price-high') return b.price - a.price
      if (sort === 'popular') return b.sold - a.sold
      return new Date(b.createdAt) - new Date(a.createdAt)
    })
  }, [categoryProducts, size, sort])

  if (!loading && !category) {
    return (
      <div className="container-luxe py-16">
        <EmptyState
          icon={PackageSearch}
          title={t('common.noResults')}
          body={t('shop.noResultsBody')}
          actionLabel={t('nav.categories')}
          actionTo="/categories"
        />
      </div>
    )
  }

  return (
    <div>
      <div className="container-luxe py-7 sm:py-10">
        <Breadcrumbs
          items={[
            { label: t('nav.home'), to: '/' },
            { label: t('nav.categories'), to: '/categories' },
            { label: category ? localize(language, category.nameEn, category.nameAr) : t('common.loading') },
          ]}
          className="mb-6"
        />

        {category ? (
          <div className="relative overflow-hidden rounded-[24px] bg-ink">
            <img
              src={category.image}
              alt=""
              className="absolute inset-0 h-full w-full object-cover opacity-70"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/25 to-transparent sm:bg-gradient-to-r sm:from-ink/80 sm:via-ink/30 sm:to-transparent" />
            <div className="relative max-w-xl px-6 py-12 sm:px-10 sm:py-16 lg:py-20">
              <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-white/60">
                {t('shop.eyebrow')}
              </p>
              <h1 className="mt-3 text-4xl font-medium tracking-[-0.04em] text-white sm:text-5xl">
                {localize(language, category.nameEn, category.nameAr)}
              </h1>
              <p className="mt-4 max-w-md text-[13px] leading-7 text-white/70">
                {localize(language, category.descriptionEn, category.descriptionAr)}
              </p>
              <p className="mt-5 text-[10px] uppercase tracking-[0.16em] text-white/50">
                {t('shop.showing', { count: categoryProducts.length, total: products.length })}
              </p>
            </div>
          </div>
        ) : (
          <div className="skeleton h-56 w-full rounded-[24px] sm:h-64" />
        )}

        <div className="no-scrollbar mt-7 flex gap-2 overflow-x-auto pb-1">
          {categories.map((item) => {
            const active = item.id === category?.id
            return (
              <Link
                key={item.id}
                to={`/categories/${item.slug}`}
                className={cn(
                  'shrink-0 rounded-full border px-4 py-2 text-[10px] font-medium uppercase tracking-[0.1em] transition',
                  active
                    ? 'border-ink bg-ink text-white'
                    : 'border-line bg-white text-muted hover:border-ink hover:text-ink',
                )}
              >
                {localize(language, item.nameEn, item.nameAr)}
              </Link>
            )
          })}
          <Link
            to="/shop"
            className="shrink-0 rounded-full border border-line bg-white px-4 py-2 text-[10px] font-medium uppercase tracking-[0.1em] text-muted transition hover:border-ink hover:text-ink"
          >
            {t('shop.title')}
          </Link>
        </div>
      </div>

      <div className="container-luxe pb-16 sm:pb-24">
        <div className="mb-7 flex flex-col gap-4 border-y border-line py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="me-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
              {t('shop.size')}:
            </span>
            <button
              type="button"
              onClick={() => setSize(null)}
              className={cn(
                'rounded-full border px-3 py-1.5 text-[10px] transition',
                !size ? 'border-ink bg-ink text-white' : 'border-line bg-white text-muted hover:border-ink hover:text-ink',
              )}
            >
              {t('common.all')}
            </button>
            {sizes.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setSize(size === item ? null : item)}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-[10px] transition',
                  size === item
                    ? 'border-ink bg-ink text-white'
                    : 'border-line bg-white text-muted hover:border-ink hover:text-ink',
                )}
              >
                {item === 'One Size' ? t('common.oneSize') : item}
              </button>
            ))}
          </div>

          <div className="relative shrink-0">
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              className="h-10 w-full appearance-none rounded-full border border-line bg-white ps-4 pe-9 text-[11px] font-medium text-ink outline-none focus:border-accent sm:w-auto"
              aria-label={t('shop.sort')}
            >
              <option value="newest">{t('shop.sortNewest')}</option>
              <option value="price-low">{t('shop.sortPriceLow')}</option>
              <option value="price-high">{t('shop.sortPriceHigh')}</option>
              <option value="popular">{t('shop.sortPopular')}</option>
            </select>
            <ChevronDown className="pointer-events-none absolute end-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <ProductCardSkeleton key={index} />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <EmptyState
            icon={PackageSearch}
            title={t('shop.noResultsTitle')}
            body={t('shop.noResultsBody')}
            actionLabel={t('shop.reset')}
            onAction={() => setSize(null)}
            className="rounded-2xl border border-dashed border-line bg-white/50"
          />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 xl:grid-cols-4">
              {visible.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
            <p className="mt-12 text-center text-[10px] uppercase tracking-[0.14em] text-muted">
              {t('shop.ending')}
            </p>
          </>
        )}
      </div>
    </div>
  )
}
