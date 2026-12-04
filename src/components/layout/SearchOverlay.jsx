import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Search, X, ArrowRight, CornerDownLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useProducts } from '../../contexts/ProductsContext'
import { useLanguage } from '../../contexts/LanguageContext'
import { cn, localize } from '../../utils'
import ImageWithFallback from '../common/ImageWithFallback'
import Price from '../common/Price'

export default function SearchOverlay({ open, onClose }) {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const { products } = useProducts()
  const [query, setQuery] = useState('')
  const inputRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (!open) return undefined
    const timer = window.setTimeout(() => inputRef.current?.focus(), 80)
    const handleKey = (event) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('keydown', handleKey)
      document.body.style.overflow = previousOverflow
    }
  }, [open, onClose])

  const results = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    if (!normalized) return []
    return products
      .filter((product) =>
        [product.nameEn, product.nameAr, product.descriptionEn, product.category]
          .join(' ')
          .toLowerCase()
          .includes(normalized),
      )
      .slice(0, 5)
  }, [products, query])

  const submitSearch = (event) => {
    event?.preventDefault()
    if (!query.trim()) return
    navigate(`/shop?q=${encodeURIComponent(query.trim())}`)
    setQuery('')
    onClose()
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[90] flex flex-col bg-canvas/98 backdrop-blur-md animate-fade-in">
      <div className="border-b border-line">
        <div className="container-luxe flex h-20 items-center gap-4">
          <Search className="h-5 w-5 shrink-0 text-muted" />
          <form onSubmit={submitSearch} className="flex flex-1 items-center gap-3">
            <input
              ref={inputRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('nav.searchPlaceholder')}
              className="w-full bg-transparent py-4 text-lg font-light tracking-[-0.02em] text-ink outline-none placeholder:text-muted/50 sm:text-2xl"
              aria-label={t('nav.searchPlaceholder')}
            />
            <button
              type="submit"
              className="hidden rounded-full border border-line px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted transition hover:border-ink hover:text-ink sm:inline-flex"
            >
              {t('common.search')}
            </button>
          </form>
          <button
            type="button"
            onClick={onClose}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line text-ink transition hover:bg-ink hover:text-white"
            aria-label={t('common.close')}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="container-luxe flex-1 overflow-y-auto py-8">
        {!query.trim() ? (
          <div className="mx-auto max-w-xl py-10 text-center">
            <p className="eyebrow mb-4">{t('nav.search')}</p>
            <h2 className="text-3xl font-medium tracking-[-0.04em] text-ink">
              {t('nav.searchHint')}
            </h2>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {['Blazer', 'Silk', 'Knit', 'Boot'].map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => setQuery(term)}
                  className="rounded-full border border-line bg-white px-4 py-2 text-[11px] text-muted transition hover:border-ink hover:text-ink"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        ) : results.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-lg text-ink">{t('nav.noSearchResults', { query })}</p>
            <button type="button" onClick={onClose} className="btn-secondary mt-6">
              {t('common.close')}
            </button>
          </div>
        ) : (
          <div className="mx-auto max-w-3xl">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                {t('nav.searchResults')}
              </p>
              <p className="text-[10px] text-muted">{t('common.results', { count: results.length })}</p>
            </div>
            <div className="space-y-2">
              {results.map((product) => (
                <Link
                  key={product.id}
                  to={`/product/${product.slug}`}
                  onClick={onClose}
                  className="flex items-center gap-4 rounded-xl border border-transparent p-3 transition hover:border-line hover:bg-white"
                >
                  <ImageWithFallback
                    src={product.images?.[0]}
                    alt={localize(language, product.nameEn, product.nameAr)}
                    className="h-16 w-14 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-sm font-medium text-ink">
                      {localize(language, product.nameEn, product.nameAr)}
                    </p>
                    <p className="mt-0.5 text-[10px] uppercase tracking-[0.12em] text-muted">
                      {product.category}
                    </p>
                  </div>
                  <Price price={product.price} compareAtPrice={product.compareAtPrice} size="sm" />
                </Link>
              ))}
            </div>
            <button
              type="button"
              onClick={submitSearch}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 py-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink transition hover:border-ink"
            >
              {t('nav.viewAllResults')}
              <CornerDownLeft className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
      <div className="border-t border-line px-5 py-3 text-center text-[10px] text-muted">
        ESC {t('common.close')}
      </div>
    </div>
  )
}
