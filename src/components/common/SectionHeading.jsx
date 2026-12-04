import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { cn } from '../../utils'

export default function SectionHeading({
  eyebrow,
  title,
  subtitle,
  alignment = 'start',
  action,
  actionTo,
  className,
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between',
        alignment === 'center' && 'sm:flex-col sm:items-center sm:text-center',
        className,
      )}
    >
      <div className={cn('max-w-2xl', alignment === 'center' && 'mx-auto')}>
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h2 className="section-title text-balance">{title}</h2>
        {subtitle && <p className="mt-4 max-w-xl text-sm leading-7 text-muted">{subtitle}</p>}
      </div>
      {action &&
        (actionTo ? (
          <Link
            to={actionTo}
            className="link-underline shrink-0 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink"
          >
            {action}
            <ArrowRight className="h-3.5 w-3.5 rtl-flip" />
          </Link>
        ) : (
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink">
            {action}
          </span>
        ))}
    </div>
  )
}
