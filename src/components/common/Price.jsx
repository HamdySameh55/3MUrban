import { useLanguage } from '../../contexts/LanguageContext'
import { cn, formatCurrency, getSalePercent } from '../../utils'

export default function Price({ price, compareAtPrice, className, size = 'base' }) {
  const { language } = useLanguage()
  const percent = getSalePercent(price, compareAtPrice)
  return (
    <div className={cn('flex flex-wrap items-center gap-x-2 gap-y-1', className)}>
      <span
        className={cn(
          'font-medium tracking-[-0.02em] text-ink',
          size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-[13px]' : 'text-[15px]',
        )}
      >
        {formatCurrency(price, language)}
      </span>
      {compareAtPrice > price && (
        <span className={cn('text-muted line-through', size === 'lg' ? 'text-base' : 'text-xs')}>
          {formatCurrency(compareAtPrice, language)}
        </span>
      )}
      {percent && size !== 'sm' && (
        <span className="text-[9px] font-semibold uppercase tracking-[0.08em] text-danger">
          −{percent}%
        </span>
      )}
    </div>
  )
}
