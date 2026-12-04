import { Minus, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../utils'

export default function QuantitySelector({
  value,
  onChange,
  min = 1,
  max = 10,
  compact = false,
  className,
}) {
  const { t } = useTranslation()
  return (
    <div
      className={cn(
        'inline-flex items-center rounded-full border border-line bg-white',
        compact ? 'h-9' : 'h-11',
        className,
      )}
    >
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        className={cn(
          'grid place-items-center text-ink transition hover:bg-sand disabled:opacity-30',
          compact ? 'h-9 w-9' : 'h-11 w-11',
        )}
        aria-label={t('aria.decreaseQuantity')}
      >
        <Minus className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
      </button>
      <span className={cn('min-w-7 text-center text-sm font-medium tabular-nums', compact && 'text-xs')}>
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        className={cn(
          'grid place-items-center text-ink transition hover:bg-sand disabled:opacity-30',
          compact ? 'h-9 w-9' : 'h-11 w-11',
        )}
        aria-label={t('aria.increaseQuantity')}
      >
        <Plus className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
      </button>
    </div>
  )
}
