import { Link } from 'react-router-dom'
import { cn } from '../../utils'

export default function EmptyState({ icon: Icon, title, body, actionLabel, actionTo, onAction, className }) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-20 text-center', className)}>
      {Icon && (
        <span className="mb-6 grid h-16 w-16 place-items-center rounded-full bg-sand text-muted">
          <Icon className="h-6 w-6" strokeWidth={1.4} />
        </span>
      )}
      <h2 className="text-2xl font-medium tracking-[-0.03em] text-ink">{title}</h2>
      {body && <p className="mt-3 max-w-md text-sm leading-7 text-muted">{body}</p>}
      {actionLabel &&
        (actionTo ? (
          <Link to={actionTo} className="btn-primary mt-7">
            {actionLabel}
          </Link>
        ) : (
          <button type="button" onClick={onAction} className="btn-primary mt-7">
            {actionLabel}
          </button>
        ))}
    </div>
  )
}
