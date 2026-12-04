import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowRight, Check } from 'lucide-react'
import { cn, isValidEmail } from '../../utils'
import { useToast } from '../../contexts/ToastContext'
import { FORMSPREE_ENDPOINT } from '../../config/formspree'

export default function NewsletterForm({ variant = 'light', className }) {
  const { t } = useTranslation()
  const { addToast } = useToast()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [subscribed, setSubscribed] = useState(false)
  const [loading, setLoading] = useState(false)
  const sendingRef = useRef(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (sendingRef.current) return
    setError('')
    if (!isValidEmail(email)) {
      setError(t('home.newsletter.invalid'))
      return
    }
    if (subscribed) return

    sendingRef.current = true
    setLoading(true)
    try {
      const response = await fetch(FORMSPREE_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          email: email.trim(),
          _subject: 'New 3MUrban newsletter subscription',
        }),
      })

      let data = null
      try {
        data = await response.json()
      } catch {
        data = null
      }

      if (!response.ok || data?.ok === false) {
        throw new Error('NEWSLETTER_SEND_FAILED')
      }

      setSubscribed(true)
      setEmail('')
      addToast(t('toast.emailSubscribed'), 'success')
    } catch {
      setError(t('home.newsletter.error'))
    } finally {
      sendingRef.current = false
      setLoading(false)
    }
  }

  if (subscribed) {
    return (
      <div
        className={cn(
          'flex items-center gap-2.5 rounded-full border px-5 py-3.5 text-sm',
          variant === 'dark'
            ? 'border-white/15 bg-white/10 text-white'
            : 'border-success/20 bg-[#E9F0EA] text-success',
          className,
        )}
      >
        <Check className="h-4 w-4" />
        {t('home.newsletter.success')}
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className={cn('w-full', className)} noValidate>
      <div
        className={cn(
          'flex items-center gap-2 rounded-full border p-1.5 transition-colors',
          variant === 'dark'
            ? 'border-white/20 bg-white/5 focus-within:border-white/50'
            : 'border-line bg-white focus-within:border-accent',
          error && 'border-danger/60',
        )}
      >
        <input
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            if (error) setError('')
          }}
          placeholder={t('home.newsletter.placeholder')}
          aria-label={t('home.newsletter.placeholder')}
          className={cn(
            'min-w-0 flex-1 bg-transparent px-4 py-2.5 text-sm outline-none',
            variant === 'dark'
              ? 'text-white placeholder:text-white/40'
              : 'text-ink placeholder:text-muted/60',
          )}
        />
        <button
          type="submit"
          disabled={loading}
          className={cn(
            'inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-5 text-[10px] font-semibold uppercase tracking-[0.12em] transition',
            variant === 'dark'
              ? 'bg-white text-ink hover:bg-accent-soft'
              : 'bg-ink text-white hover:bg-accent-dark',
          )}
        >
          {loading ? (
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" />
          ) : (
            <ArrowRight className="h-3.5 w-3.5 rtl-flip" />
          )}
          <span className="hidden sm:inline">{t('home.newsletter.cta')}</span>
        </button>
      </div>
      {error && <p className="mt-2 ps-4 text-xs text-danger">{error}</p>}
    </form>
  )
}
