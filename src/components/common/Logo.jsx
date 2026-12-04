import { Link } from 'react-router-dom'
import { cn } from '../../utils'

export default function Logo({ light = false, className, onClick, compact = false }) {
  return (
    <Link
      to="/"
      onClick={onClick}
      className={cn('group inline-flex items-center gap-2.5', className)}
      aria-label="3MUrban home"
    >
      <span
        className={cn(
          'grid h-9 w-9 place-items-center rounded-full border text-[10px] font-bold tracking-[-0.02em] transition-transform duration-500 group-hover:rotate-6',
          light ? 'border-white/30 text-white' : 'border-ink text-ink',
        )}
      >
        3M
      </span>
      {!compact && (
        <span className={cn('flex flex-col leading-none', light ? 'text-white' : 'text-ink')}>
          <span className="text-[18px] font-semibold tracking-[-0.04em]">3MUrban</span>
          <span
            className={cn(
              'mt-1 text-[7px] font-medium uppercase tracking-[0.26em]',
              light ? 'text-white/50' : 'text-muted',
            )}
          >
            Modern fashion
          </span>
        </span>
      )}
    </Link>
  )
}
