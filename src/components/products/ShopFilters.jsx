import { useState } from 'react'
import { ChevronDown, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useLanguage } from '../../contexts/LanguageContext'
import { cn, localize } from '../../utils'

const priceRanges = [
  { id: 'under-150', min: 0, max: 149.99, labelKey: 'shop.priceUnder' },
  { id: '150-250', min: 150, max: 250, labelKey: 'shop.priceMid' },
  { id: '250-350', min: 250.01, max: 350, labelKey: 'shop.priceHigh' },
  { id: 'over-350', min: 350.01, max: Infinity, labelKey: 'shop.priceLuxury' },
]

function FilterSection({ title, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="border-b border-line py-5">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center justify-between gap-3 text-start"
        aria-expanded={open}
      >
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink">{title}</span>
        <ChevronDown className={cn('h-4 w-4 text-muted transition-transform', open && 'rotate-180')} />
      </button>
      {open && <div className="mt-4 space-y-2.5">{children}</div>}
    </div>
  )
}

function CheckRow({ checked, onChange, label, count, swatch }) {
  return (
    <label className="group flex cursor-pointer items-center gap-2.5 text-sm text-muted transition-colors hover:text-ink">
      <span
        className={cn(
          'relative grid h-4 w-4 shrink-0 place-items-center rounded border transition-colors',
          checked ? 'border-ink bg-ink text-white' : 'border-line bg-white group-hover:border-muted',
        )}
      >
        <input
          type="checkbox"
          checked={checked}
          onChange={onChange}
          className="absolute inset-0 cursor-pointer opacity-0"
        />
        {checked && (
          <svg viewBox="0 0 10 8" className="h-2 w-2" fill="none" aria-hidden="true">
            <path d="M1 4 4 7 9 1" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>
      {swatch && (
        <span
          className="h-3.5 w-3.5 shrink-0 rounded-full border border-ink/10"
          style={{ backgroundColor: swatch }}
        />
      )}
      <span className="flex-1">{label}</span>
      {typeof count === 'number' && <span className="text-[10px] text-muted/60">{count}</span>}
    </label>
  )
}

export default function ShopFilters({
  products,
  categories,
  filters,
  onChange,
  onClear,
  className,
  showHeader = true,
}) {
  const { t } = useTranslation()
  const { language } = useLanguage()

  const sizes = [...new Set(products.flatMap((product) => product.sizes || []))].sort((a, b) => {
    const numericA = Number(a)
    const numericB = Number(b)
    if (Number.isFinite(numericA) && Number.isFinite(numericB)) return numericA - numericB
    return a.localeCompare(b)
  })

  const colors = Object.values(
    products.reduce((acc, product) => {
      ;(product.colors || []).forEach((color) => {
        if (!acc[color.hex]) acc[color.hex] = { ...color, count: 1 }
        else acc[color.hex].count += 1
      })
      return acc
    }, {}),
  )

  const toggleArrayValue = (key, value) => {
    const current = filters[key] || []
    onChange({
      [key]: current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
    })
  }

  const countForCategory = (categoryId) =>
    products.filter((product) => product.category === categoryId).length

  return (
    <div className={cn('w-full', className)}>
      {showHeader && (
        <div className="mb-2 flex items-center justify-between gap-3 border-b border-line pb-4">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink">
            {t('shop.filters')}
          </h2>
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-[0.08em] text-muted transition hover:text-ink"
          >
            <X className="h-3 w-3" />
            {t('shop.clearAll')}
          </button>
        </div>
      )}

      <FilterSection title={t('shop.category')}>
        {categories.map((category) => (
          <CheckRow
            key={category.id}
            checked={filters.categories?.includes(category.id)}
            onChange={() => toggleArrayValue('categories', category.id)}
            label={localize(language, category.nameEn, category.nameAr)}
            count={countForCategory(category.id)}
          />
        ))}
      </FilterSection>

      <FilterSection title={t('shop.price')}>
        {priceRanges.map((range) => (
          <label
            key={range.id}
            className="flex cursor-pointer items-center gap-2.5 text-sm text-muted transition-colors hover:text-ink"
          >
            <span
              className={cn(
                'grid h-4 w-4 place-items-center rounded-full border transition-colors',
                filters.price === range.id ? 'border-ink' : 'border-line',
              )}
            >
              <input
                type="radio"
                name="price-range"
                checked={filters.price === range.id}
                onChange={() => onChange({ price: filters.price === range.id ? null : range.id })}
                className="sr-only"
              />
              {filters.price === range.id && <span className="h-2 w-2 rounded-full bg-ink" />}
            </span>
            <span>{t(range.labelKey)}</span>
          </label>
        ))}
      </FilterSection>

      <FilterSection title={t('shop.size')}>
        <div className="flex flex-wrap gap-2">
          {sizes.map((size) => {
            const active = filters.sizes?.includes(size)
            return (
              <button
                key={size}
                type="button"
                onClick={() => toggleArrayValue('sizes', size)}
                className={cn(
                  'min-w-10 rounded-lg border px-2.5 py-2 text-[11px] font-medium transition',
                  active
                    ? 'border-ink bg-ink text-white'
                    : 'border-line bg-white text-muted hover:border-ink hover:text-ink',
                )}
                aria-pressed={active}
              >
                {size === 'One Size' ? t('common.oneSize') : size}
              </button>
            )
          })}
        </div>
      </FilterSection>

      <FilterSection title={t('shop.color')} defaultOpen={false}>
        {colors.map((color) => (
          <CheckRow
            key={color.hex}
            checked={filters.colors?.includes(color.hex)}
            onChange={() => toggleArrayValue('colors', color.hex)}
            label={localize(language, color.nameEn, color.nameAr)}
            count={color.count}
            swatch={color.hex}
          />
        ))}
      </FilterSection>
    </div>
  )
}

export { priceRanges }
