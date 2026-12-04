import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { cn } from '../../utils'

export default function Breadcrumbs({ items = [], className }) {
  return (
    <nav aria-label="Breadcrumb" className={cn('flex flex-wrap items-center gap-1.5', className)}>
      {items.map((item, index) => {
        const isLast = index === items.length - 1
        return (
          <span key={`${item.label}-${index}`} className="inline-flex items-center gap-1.5">
            {item.to && !isLast ? (
              <Link
                to={item.to}
                className="text-[11px] text-muted transition-colors hover:text-ink"
              >
                {item.label}
              </Link>
            ) : (
              <span className={cn('text-[11px]', isLast ? 'text-ink' : 'text-muted')}>
                {item.label}
              </span>
            )}
            {!isLast && <ChevronRight className="h-3 w-3 text-muted/50 rtl-flip" />}
          </span>
        )
      })}
    </nav>
  )
}
