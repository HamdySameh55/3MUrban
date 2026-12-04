import { Star } from 'lucide-react'
import { cn } from '../../utils'

export default function RatingStars({ rating = 0, count, showValue = false, className, size = 'sm' }) {
  const rounded = Math.round(rating)
  return (
    <div className={cn('flex items-center gap-1.5', className)}>
      <div className="flex items-center gap-0.5" aria-label={`${rating} out of 5`}>
        {Array.from({ length: 5 }).map((_, index) => (
          <Star
            key={index}
            className={cn(
              size === 'sm' ? 'h-3 w-3' : 'h-4 w-4',
              index < rounded ? 'fill-accent text-accent' : 'fill-transparent text-line',
            )}
            strokeWidth={1.5}
          />
        ))}
      </div>
      {showValue && <span className="text-[11px] font-medium text-ink">{Number(rating).toFixed(1)}</span>}
      {typeof count === 'number' && <span className="text-[11px] text-muted">({count})</span>}
    </div>
  )
}
