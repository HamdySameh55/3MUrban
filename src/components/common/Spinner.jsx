import { cn } from '../../utils'

export default function Spinner({ className, size = 'md' }) {
  return (
    <span
      className={cn(
        'inline-block animate-spin rounded-full border-2 border-current border-r-transparent align-[-0.125em]',
        size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-8 w-8' : 'h-5 w-5',
        className,
      )}
      role="status"
      aria-label="Loading"
    />
  )
}
