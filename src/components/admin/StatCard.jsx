import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../utils'

export default function StatCard({ label, value, change, icon: Icon, accent = false, suffix, className }) {
  const { t } = useTranslation()
  const positive = Number(change) >= 0
  return (
    <div
      className={cn(
        'admin-card relative overflow-hidden',
        accent && 'border-ink bg-ink text-white',
        className,
      )}
    >
      {accent && (
        <div className="pointer-events-none absolute -end-8 -top-8 h-28 w-28 rounded-full bg-accent/20 blur-2xl" />
      )}
      <div className="flex items-start justify-between gap-3">
        <p className={cn('text-[10px] font-semibold uppercase tracking-[0.14em]', accent ? 'text-white/50' : 'text-muted')}>
          {label}
        </p>
        {Icon && (
          <span
            className={cn(
              'grid h-8 w-8 place-items-center rounded-lg',
              accent ? 'bg-white/10 text-accent-light' : 'bg-sand text-muted',
            )}
          >
            <Icon className="h-4 w-4" strokeWidth={1.6} />
          </span>
        )}
      </div>
      <p
        className={cn(
          'mt-4 text-2xl font-medium tracking-[-0.04em] sm:text-[28px]',
          accent ? 'text-white' : 'text-ink',
        )}
      >
        {value}
        {suffix && <span className="ms-1 text-sm font-normal text-current opacity-50">{suffix}</span>}
      </p>
      {typeof change !== 'undefined' && (
        <div className="mt-3 flex items-center gap-1.5 text-[10px]">
          <span
            className={cn(
              'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-medium',
              positive
                ? accent
                  ? 'bg-white/10 text-[#B9D4C0]'
                  : 'bg-[#E9F0EA] text-success'
                : accent
                  ? 'bg-white/10 text-[#E7B9B4]'
                  : 'bg-[#F7E9E7] text-danger',
            )}
          >
            {positive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
            {positive ? '+' : ''}
            {change}%
          </span>
          <span className={accent ? 'text-white/35' : 'text-muted/70'}>{t('admin.growth')}</span>
        </div>
      )}
    </div>
  )
}
