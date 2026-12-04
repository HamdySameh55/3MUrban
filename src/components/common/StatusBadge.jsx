import { useTranslation } from 'react-i18next'
import { cn } from '../../utils'

const styles = {
  pending: 'bg-[#F5EEDC] text-[#8A6B2E]',
  confirmed: 'bg-[#E9F0EA] text-success',
  processing: 'bg-accent-soft text-accent-dark',
  shipped: 'bg-[#E8EDF1] text-[#4E6474]',
  delivered: 'bg-[#E9F0EA] text-success',
  cancelled: 'bg-[#F7E9E7] text-danger',
  paid: 'bg-[#E9F0EA] text-success',
  refunded: 'bg-sand text-muted',
  active: 'bg-[#E9F0EA] text-success',
  inactive: 'bg-sand text-muted',
  published: 'bg-[#E9F0EA] text-success',
  draft: 'bg-sand text-muted',
  lowStock: 'bg-[#F5EEDC] text-[#8A6B2E]',
  inStock: 'bg-[#E9F0EA] text-success',
  outOfStock: 'bg-[#F7E9E7] text-danger',
}

export default function StatusBadge({ status, label, className, dot = true }) {
  const { t } = useTranslation()
  const text = label || t(`status.${status}`)
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-medium',
        styles[status] || 'bg-sand text-muted',
        className,
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />}
      {text}
    </span>
  )
}
