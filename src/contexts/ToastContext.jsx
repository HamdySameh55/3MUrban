import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { CheckCircle2, Info, X, AlertCircle } from 'lucide-react'
import { cn } from '../utils'

const ToastContext = createContext(null)

const icons = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const removeToast = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const addToast = useCallback(
    (message, type = 'success', options = {}) => {
      const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`
      setToasts((current) => [...current.slice(-3), { id, message, type, duration: options.duration ?? 3200 }])
      window.setTimeout(() => removeToast(id), options.duration ?? 3200)
      return id
    },
    [removeToast],
  )

  const value = useMemo(() => ({ addToast, removeToast }), [addToast, removeToast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed bottom-5 z-[120] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2.5 sm:bottom-7"
        style={{ insetInlineEnd: '1.5rem' }}
        aria-live="polite"
      >
        {toasts.map((toast) => {
          const Icon = icons[toast.type] || Info
          return (
            <div
              key={toast.id}
              className={cn(
                'pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3.5 shadow-float backdrop-blur',
                toast.type === 'error'
                  ? 'border-danger/20 bg-[#FBF3F1] text-danger'
                  : toast.type === 'info'
                    ? 'border-line bg-white/95 text-ink'
                    : 'border-ink/10 bg-ink text-white',
              )}
              role="status"
            >
              <Icon className={cn('mt-0.5 h-[18px] w-[18px] shrink-0', toast.type === 'success' && 'text-accent-light')} />
              <p className="flex-1 text-[13px] font-medium leading-5">{toast.message}</p>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="rounded-full p-0.5 opacity-60 transition hover:opacity-100"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside ToastProvider')
  return context
}
