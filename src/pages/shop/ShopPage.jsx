import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ChevronDown, RefreshCw, Search, SearchX, SlidersHorizontal, X } from 'lucide-react'
import { useProducts } from '../../contexts/ProductsContext'
import { useLanguage } from '../../contexts/LanguageContext'
import { useDebounce } from '../../hooks'
import { cn, localize } from '../../utils'
import ProductCard from '../../components/products/ProductCard'
import { ProductCardSkeleton } from '../../components/products/ProductGrid'
import ShopFilters, { priceRanges } from '../../components/products/ShopFilters'
import Breadcrumbs from '../../components/common/Breadcrumbs'
import EmptyState from '../../components/common/EmptyState'

const initialFilters = {
  categories: [],
  price: null,
  sizes: [],
  colors: [],
}

export default function ShopPage() {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const { products, categories, loading, error, refresh } = useProducts()
  const [searchParams] = useSearchParams()
  const queryParam = searchParams.get('q') || ''
  const sortParam = searchParams.get('sort') || 'newest'

  const [search, setSearch] = useState(queryParam)
  const [filters, setFilters] = useState(initialFilters)
  const [sort, setSort] = useState(
    ['newest', 'price-low', 'price-high', 'popular'].includes(sortParam) ? sortParam : 'newest',
  )
  const [visibleCount, setVisibleCount] = useState(8)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const debouncedSearch = useDebounce(search, 250)

  useEffect(() => {
    setSearch(queryParam)
  }, [queryParam])

  useEffect(() => {
    setVisibleCount(8)
  }, [debouncedSearch, filters, sort])

  useEffect(() => {
    if (!drawerOpen) return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [drawerOpen])

  const updateFilters = (partial) => setFilters((current) => ({ ...current, ...partial }))
  const clearFilters = () => setFilters(initialFilters)

  const filteredProducts = useMemo(() => {
    const normalized = debouncedSearch.trim().toLowerCase()
    const priceRange = priceRanges.find((range) => range.id === filters.price)

    const filtered = products.filter((product) => {
      if (normalized) {
        const searchable = [product.nameEn, product.nameAr, product.descriptionEn, product.descriptionAr]
          .join(' ')
          .toLowerCase()
        if (!searchable.includes(normalized)) return false
      }
      if (filters.categories.length && !filters.categories.includes(product.category)) return false
      if (priceRange && (product.price < priceRange.min || product.price > priceRange.max)) return false
      if (filters.sizes.length && !product.sizes.some((size) => filters.sizes.includes(size))) return false
      if (
        filters.colors.length &&
        !product.colors.some((color) => filters.colors.includes(color.hex))
      )
        return false
      return true
    })

    return filtered.sort((a, b) => {
      if (sort === 'price-low') return a.price - b.price
      if (sort === 'price-high') return b.price - a.price
      if (sort === 'popular') return b.sold - a.sold
      return new Date(b.createdAt) - new Date(a.createdAt)
    })
  }, [products, debouncedSearch, filters, sort])

  const activeChips = useMemo(() => {
    const chips = []
    filters.categories.forEach((id) => {
      const category = categories.find((item) => item.id === id)
      if (category) {
        chips.push({
          key: `category-${id}`,
          label: localize(language, category.nameEn, category.nameAr),
          onRemove: () =>
            updateFilters({ categories: filters.categories.filter((item) => item !== id) }),
        })
      }
    })
    if (filters.price) {
      const range = priceRanges.find((item) => item.id === filters.price)
      chips.push({
        key: `price-${filters.price}`,
        label: t(range.labelKey),
        onRemove: () => updateFilters({ price: null }),
      })
    }
    filters.sizes.forEach((size) => {
      chips.push({
        key: `size-${size}`,
        label: size === 'One Size' ? t('common.oneSize') : size,
        onRemove: () => updateFilters({ sizes: filters.sizes.filter((item) => item !== size) }),
      })
    })
    filters.colors.forEach((hex) => {
      const color = products.flatMap((product) => product.colors).find((item) => item.hex === hex)
      if (color) {
        chips.push({
          key: `color-${hex}`,
          label: localize(language, color.nameEn, color.nameAr),
          swatch: hex,
          onRemove: () => updateFilters({ colors: filters.colors.filter((item) => item !== hex) }),
        })
      }
    })
    return chips
  }, [filters, categories, language, products, t])

  const activeFilterCount =
    filters.categories.length + filters.sizes.length + filters.colors.length + (filters.price ? 1 : 0)
  const visibleProducts = filteredProducts.slice(0, visibleCount)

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

  return (
    <div className="container-luxe py-8 sm:py-12">
      <Breadcrumbs
        items={[{ label: t('nav.home'), to: '/' }, { label: t('nav.shop') }]}
        className="mb-7"
      />

      <div className="mb-8 max-w-2xl">
        <p className="eyebrow mb-3">{t('shop.eyebrow')}</p>
        <h1 className="page-heading">{debouncedSearch ? t('shop.searchResults', { query: debouncedSearch }) : t('shop.title')}</h1>
        <p className="mt-3 text-sm leading-7 text-muted">{t('shop.subtitle')}</p>
      </div>

      <div className="mb-6 flex flex-col gap-3 border-y border-line py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-ink lg:hidden"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {t('shop.filters')}
            {activeFilterCount > 0 && (
              <span className="grid h-4 min-w-4 place-items-center rounded-full bg-ink px-1 text-[8px] text-white">
                {activeFilterCount}
              </span>
            )}
          </button>
          <p className="hidden text-[11px] text-muted sm:block">
            {loading ? t('common.loading') : t('shop.showing', { count: filteredProducts.length, total: products.length })}
          </p>
        </div>

        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('shop.searchPlaceholder')}
              className="input h-10 rounded-full py-2 ps-10 pe-9 text-[12px]"
              aria-label={t('shop.searchPlaceholder')}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute end-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted hover:text-ink"
                aria-label={t('common.clear')}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="relative shrink-0">
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              className="h-10 appearance-none rounded-full border border-line bg-white ps-4 pe-9 text-[11px] font-medium text-ink outline-none focus:border-accent"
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
      </div>

      {activeChips.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted">
            {t('shop.activeFilters')}:
          </span>
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.onRemove}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-[10px] text-ink transition hover:border-ink"
            >
              {chip.swatch && (
                <span
                  className="h-2.5 w-2.5 rounded-full border border-ink/10"
                  style={{ backgroundColor: chip.swatch }}
                />
              )}
              {chip.label}
              <X className="h-3 w-3 text-muted" />
            </button>
          ))}
          <button
            type="button"
            onClick={clearFilters}
            className="text-[10px] font-medium uppercase tracking-[0.08em] text-muted underline decoration-line underline-offset-4 transition hover:text-ink"
          >
            {t('shop.clearAll')}
          </button>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[230px_1fr] xl:grid-cols-[250px_1fr] xl:gap-10">
        <aside className="hidden lg:block">
          <div className="sticky top-28">
            <ShopFilters
              products={products}
              categories={categories}
              filters={filters}
              onChange={updateFilters}
              onClear={clearFilters}
            />
          </div>
        </aside>

        <div>
          {loading ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3">
              {Array.from({ length: 8 }).map((_, index) => (
                <ProductCardSkeleton key={index} />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title={t('shop.noResultsTitle')}
              body={t('shop.noResultsBody')}
              actionLabel={t('shop.reset')}
              onAction={() => {
                clearFilters()
                setSearch('')
              }}
              className="rounded-2xl border border-dashed border-line bg-white/50"
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3">
                {visibleProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              <div className="mt-12 flex flex-col items-center gap-4">
                {visibleCount < filteredProducts.length ? (
                  <button
                    type="button"
                    onClick={() => setVisibleCount((current) => current + 8)}
                    className="btn-secondary min-w-44"
                  >
                    {t('shop.loadMore')}
                  </button>
                ) : (
                  <p className="text-[10px] uppercase tracking-[0.14em] text-muted">{t('shop.ending')}</p>
                )}
                <p className="text-[10px] text-muted">
                  {t('shop.showing', { count: visibleProducts.length, total: filteredProducts.length })}
                </p>
              </div>
            </>
          )}
        </div>
      </div>

      {drawerOpen && (
        <div className="fixed inset-0 z-[85] lg:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]"
            aria-label={t('common.close')}
          />
          <div className="absolute inset-y-0 end-0 flex w-[90%] max-w-sm flex-col bg-canvas shadow-float">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-ink">
                {t('shop.refine')}
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="grid h-9 w-9 place-items-center rounded-full border border-line text-ink"
                aria-label={t('common.close')}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="thin-scrollbar flex-1 overflow-y-auto px-5 py-2">
              <ShopFilters
                products={products}
                categories={categories}
                filters={filters}
                onChange={updateFilters}
                onClear={clearFilters}
                showHeader={false}
              />
            </div>
            <div className="border-t border-line p-4">
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="btn-primary w-full"
              >
                {t('shop.mobileApply', { count: filteredProducts.length })}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
