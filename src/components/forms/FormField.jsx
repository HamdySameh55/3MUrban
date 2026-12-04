import { cn } from '../../utils'

export default function FormField({ label, htmlFor, error, hint, required, children, className }) {
  return (
    <div className={cn('w-full', className)}>
      {label && (
        <label htmlFor={htmlFor} className="label">
          {label}
          {required && <span className="ms-1 text-danger">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="mt-1.5 text-[11px] text-danger" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1.5 text-[10px] text-muted">{hint}</p>
      )}
    </div>
  )
}
