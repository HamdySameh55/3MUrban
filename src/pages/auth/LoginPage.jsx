import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowRight } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { isValidEmail } from '../../utils'
import FormField from '../../components/forms/FormField'
import Input, { PasswordInput } from '../../components/forms/Input'

const REMEMBER_KEY = '3murban-remembered-email'

export default function LoginPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()
  const { addToast } = useToast()

  const remembered = (() => {
    try {
      return localStorage.getItem(REMEMBER_KEY) || ''
    } catch {
      return ''
    }
  })()

  const [form, setForm] = useState({ email: remembered, password: '' })
  const [remember, setRemember] = useState(Boolean(remembered))
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(false)
  const [lockedOut, setLockedOut] = useState(false)

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      const next = { ...current }
      delete next[field]
      return next
    })
    setFormError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const next = {}
    if (!form.email.trim()) next.email = t('checkout.validationRequired')
    else if (!isValidEmail(form.email)) next.email = t('auth.invalidEmail')
    if (!form.password) next.password = t('checkout.validationRequired')
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setLoading(true)
    setFormError('')
    try {
      const user = await login(form.email, form.password)
      try {
        if (remember) localStorage.setItem(REMEMBER_KEY, form.email.trim().toLowerCase())
        else localStorage.removeItem(REMEMBER_KEY)
      } catch {
        // Remembering the email is optional.
      }
      addToast(t('auth.loginSuccess', { name: user.name.split(' ')[0] }), 'success')
      const from = location.state?.from
      const isAdmin = user?.role?.toLowerCase() === 'admin'
      const defaultDest = isAdmin ? '/admin' : '/account'
      // Only honor `from` if it is authorized for this role.
      const dest = from && (isAdmin ? from.startsWith('/admin') : !from.startsWith('/admin'))
        ? from
        : defaultDest
      navigate(dest, { replace: true })
    } catch (error) {
      if (error?.code === 'TOO_MANY_FAILED_ATTEMPTS') {
        setLockedOut(true)
      } else {
        setFormError(
          error?.code === 'INVALID_CREDENTIALS' ? t('auth.invalidCredentials') : t('common.somethingWentWrong'),
        )
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <p className="eyebrow mb-3">{t('auth.loginEyebrow')}</p>
      <h1 className="text-3xl font-medium tracking-[-0.04em] text-ink">{t('auth.loginTitle')}</h1>
      <p className="mt-3 text-sm leading-7 text-muted">{t('auth.loginSubtitle')}</p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
        {lockedOut && (
          <div className="rounded-xl border border-accent/20 bg-accent-soft/40 px-5 py-4 text-center" role="alert">
            <p className="text-[13px] font-medium text-ink">{t('auth.lockoutTitle')}</p>
            <p className="mt-2 text-[12px] leading-6 text-muted">{t('auth.lockoutMessage')}</p>
            <p className="mt-2 text-[12px] text-muted">{t('auth.lockoutSupport')}</p>
            <button
              type="button"
              onClick={() => setLockedOut(false)}
              className="mt-3 text-[11px] font-medium text-accent-dark underline decoration-accent/30 underline-offset-4 transition hover:text-ink"
            >
              {t('auth.backToLogin')}
            </button>
          </div>
        )}
        {formError && !lockedOut && (
          <div className="rounded-xl border border-danger/20 bg-[#FBF3F1] px-4 py-3 text-[12px] text-danger" role="alert">
            {formError}
          </div>
        )}

        <FormField label={t('auth.email')} htmlFor="login-email" error={errors.email}>
          <Input
            id="login-email"
            type="email"
            value={form.email}
            onChange={(event) => update('email', event.target.value)}
            error={errors.email}
            autoComplete="email"
            placeholder={t('auth.emailPlaceholder')}
          />
        </FormField>

        <div>
          <FormField label={t('auth.password')} htmlFor="login-password" error={errors.password}>
            <PasswordInput
              id="login-password"
              value={form.password}
              onChange={(event) => update('password', event.target.value)}
              error={errors.password}
              autoComplete="current-password"
              placeholder={t('auth.passwordPlaceholder')}
            />
          </FormField>
          <div className="mt-3 flex items-center justify-between gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-[11px] text-muted">
              <span className="relative grid h-3.5 w-3.5 place-items-center rounded border border-line bg-white has-[:checked]:border-ink has-[:checked]:bg-ink">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(event) => setRemember(event.target.checked)}
                  className="peer absolute inset-0 cursor-pointer opacity-0"
                />
                <svg viewBox="0 0 10 8" className="hidden h-2 w-2 text-white peer-checked:block" fill="none" aria-hidden="true">
                  <path d="M1 4 4 7 9 1" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              {t('auth.remember')}
            </label>

          </div>
        </div>

        <button type="submit" disabled={loading || lockedOut} className="btn-primary w-full">
          {loading ? (
            <>
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" />
              {t('common.loading')}
            </>
          ) : (
            <>
              {t('auth.login')}
              <ArrowRight className="h-4 w-4 rtl-flip" />
            </>
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-[12px] text-muted">
        {t('auth.noAccount')}{' '}
        <Link to="/auth/register" className="font-medium text-ink underline decoration-line underline-offset-4">
          {t('auth.createOne')}
        </Link>
      </p>
    </div>
  )
}
