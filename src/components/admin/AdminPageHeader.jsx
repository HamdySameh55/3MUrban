import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'

export default function AdminPageHeader({ eyebrow, title, subtitle, action, backTo, backLabel }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {backTo && (
          <Link
            to={backTo}
            className="mb-3 inline-flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.1em] text-muted transition hover:text-ink"
          >
            <ChevronRight className="h-3 w-3 rotate-180 rtl:rotate-0" />
            {backLabel}
          </Link>
        )}
        {eyebrow && (
          <p className="mb-2 text-[9px] font-semibold uppercase tracking-[0.16em] text-accent">{eyebrow}</p>
        )}
        <h2 className="text-2xl font-medium tracking-[-0.035em] text-ink sm:text-3xl">{title}</h2>
        {subtitle && <p className="mt-2 max-w-2xl text-[12px] leading-6 text-muted">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
