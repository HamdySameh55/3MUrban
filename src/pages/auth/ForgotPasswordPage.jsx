import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, ArrowRight, Mail } from 'lucide-react'
import { authService } from '../../services/authService'
import { isValidEmail } from '../../utils'
import FormField from '../../components/forms/FormField'
import Input from '../../components/forms/Input'

export default function ForgotPasswordPage() {
  const { t } = useTranslation()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [sentTo, setSentTo] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!email.trim()) {
      setError(t('checkout.validationRequired'))
      return
    }
    if (!isValidEmail(email)) {
      setError(t('auth.invalidEmail'))
      return
    }
    setError('')
    setLoading(true)
    try {
      await authService.forgotPassword(email)
      setSentTo(email.trim().toLowerCase())
    } catch {
      setError(t('common.somethingWentWrong'))
    } finally {
      setLoading(false)
    }
  }

  if (sentTo) {
    return (
      <div>
        <span className="mb-6 grid h-14 w-14 place-items-center rounded-full bg-accent-soft text-accent-dark">
          <Mail className="h-6 w-6" strokeWidth={1.5} />
        </span>
        <h1 className="text-3xl font-medium tracking-[-0.04em] text-ink">{t('auth.forgotTitle')}</h1>
        <p className="mt-4 text-sm leading-7 text-muted">{t('auth.resetSent', { email: sentTo })}</p>
        <div className="mt-5 rounded-xl bg-canvas px-4 py-3 text-[11px] leading-5 text-muted">
          {t('auth.forgotInfo')}
        </div>
        <Link to="/auth/login" className="btn-primary mt-7 w-full">
          <ArrowLeft className="h-4 w-4 rtl-flip" />
          {t('auth.backToLogin')}
        </Link>
      </div>
    )
  }

  return (
    <div>
      <p className="eyebrow mb-3">{t('auth.forgotEyebrow')}</p>
      <h1 className="text-3xl font-medium tracking-[-0.04em] text-ink">{t('auth.forgotTitle')}</h1>
      <p className="mt-3 text-sm leading-7 text-muted">{t('auth.forgotSubtitle')}</p>

      <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
        <FormField label={t('auth.email')} htmlFor="forgot-email" error={error}>
          <Input
            id="forgot-email"
            type="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              setError('')
            }}
            error={error}
            autoComplete="email"
            placeholder={t('auth.emailPlaceholder')}
          />
        </FormField>

        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? (
            <>
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" />
              {t('common.loading')}
            </>
          ) : (
            <>
              {t('auth.sendReset')}
              <ArrowRight className="h-4 w-4 rtl-flip" />
            </>
          )}
        </button>
      </form>

      <div className="mt-5 rounded-xl bg-canvas px-4 py-3 text-[11px] leading-5 text-muted">
        {t('auth.forgotInfo')}
      </div>

      <Link
        to="/auth/login"
        className="mt-7 inline-flex items-center gap-1.5 text-[11px] font-medium text-muted transition hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5 rtl-flip" />
        {t('auth.backToLogin')}
      </Link>
    </div>
  )
}
