import { forwardRef, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../utils'

const Input = forwardRef(function Input({ className, error, ...props }, ref) {
  return <input ref={ref} className={cn('input', error && 'input-error', className)} {...props} />
})

export const PasswordInput = forwardRef(function PasswordInput(
  { className, error, ...props },
  ref,
) {
  const { t } = useTranslation()
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative">
      <input
        ref={ref}
        type={visible ? 'text' : 'password'}
        className={cn('input pe-12', error && 'input-error', className)}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        className="absolute end-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-muted transition hover:text-ink"
        aria-label={t('aria.togglePassword')}
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  )
})

export const Select = forwardRef(function Select({ className, error, children, ...props }, ref) {
  return (
    <select ref={ref} className={cn('select', error && 'input-error', className)} {...props}>
      {children}
    </select>
  )
})

export const Textarea = forwardRef(function Textarea({ className, error, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      className={cn('input min-h-28 resize-y', error && 'input-error', className)}
      {...props}
    />
  )
})

export const Checkbox = forwardRef(function Checkbox({ label, error, className, ...props }, ref) {
  return (
    <div>
      <label className={cn('flex cursor-pointer items-start gap-2.5 text-sm text-muted', className)}>
        <span className="relative mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded border border-line bg-white transition has-[:checked]:border-ink has-[:checked]:bg-ink">
          <input ref={ref} type="checkbox" className="peer absolute inset-0 cursor-pointer opacity-0" {...props} />
          <svg
            viewBox="0 0 10 8"
            className="hidden h-2 w-2 text-white peer-checked:block"
            fill="none"
            aria-hidden="true"
          >
            <path d="M1 4 4 7 9 1" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        {label && <span className="leading-5">{label}</span>}
      </label>
      {error && <p className="mt-1.5 ps-7 text-[11px] text-danger">{error}</p>}
    </div>
  )
})

export default Input
