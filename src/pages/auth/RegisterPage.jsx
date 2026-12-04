import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowRight } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { isValidEmail } from '../../utils'
import FormField from '../../components/forms/FormField'
import Input, { PasswordInput } from '../../components/forms/Input'

export default function RegisterPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { register } = useAuth()
  const { addToast } = useToast()

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [terms, setTerms] = useState(false)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(false)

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
    if (!form.name.trim()) next.name = t('auth.nameRequired')
    if (!form.email.trim()) next.email = t('checkout.validationRequired')
    else if (!isValidEmail(form.email)) next.email = t('auth.invalidEmail')
    if (!form.password) next.password = t('checkout.validationRequired')
    else if (form.password.length < 8) next.password = t('auth.passwordLength')
    if (form.confirmPassword !== form.password) next.confirmPassword = t('auth.passwordMismatch')
    if (!terms) next.terms = t('auth.termsRequired')

    setErrors(next)
    if (Object.keys(next).length > 0) return

    setLoading(true)
    setFormError('')
    try {
      await register({
        name: form.name,
        email: form.email,
        password: form.password,
      })
      addToast(t('auth.registerSuccess'), 'success')
      navigate('/account', { replace: true })
    } catch (error) {
      if (error?.code === 'EMAIL_IN_USE') {
        setErrors((current) => ({ ...current, email: t('auth.emailInUse') }))
      } else {
        setFormError(t('common.somethingWentWrong'))
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <p className="eyebrow mb-3">{t('auth.registerEyebrow')}</p>
      <h1 className="text-3xl font-medium tracking-[-0.04em] text-ink">{t('auth.registerTitle')}</h1>
      <p className="mt-3 text-sm leading-7 text-muted">{t('auth.registerSubtitle')}</p>

      <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
        {formError && (
          <div className="rounded-xl border border-danger/20 bg-[#FBF3F1] px-4 py-3 text-[12px] text-danger" role="alert">
            {formError}
          </div>
        )}

        <FormField label={t('auth.name')} htmlFor="register-name" error={errors.name}>
          <Input
            id="register-name"
            value={form.name}
            onChange={(event) => update('name', event.target.value)}
            error={errors.name}
            autoComplete="name"
            placeholder={t('auth.namePlaceholder')}
          />
        </FormField>

        <FormField label={t('auth.email')} htmlFor="register-email" error={errors.email}>
          <Input
            id="register-email"
            type="email"
            value={form.email}
            onChange={(event) => update('email', event.target.value)}
            error={errors.email}
            autoComplete="email"
            placeholder={t('auth.emailPlaceholder')}
          />
        </FormField>

        <FormField
          label={t('auth.password')}
          htmlFor="register-password"
          error={errors.password}
          hint={t('auth.passwordHint')}
        >
          <PasswordInput
            id="register-password"
            value={form.password}
            onChange={(event) => update('password', event.target.value)}
            error={errors.password}
            autoComplete="new-password"
            placeholder={t('auth.passwordPlaceholder')}
          />
        </FormField>

        <FormField label={t('auth.confirmPassword')} htmlFor="register-confirm" error={errors.confirmPassword}>
          <PasswordInput
            id="register-confirm"
            value={form.confirmPassword}
            onChange={(event) => update('confirmPassword', event.target.value)}
            error={errors.confirmPassword}
            autoComplete="new-password"
            placeholder={t('auth.passwordPlaceholder')}
          />
        </FormField>

        <div>
          <label className="flex cursor-pointer items-start gap-2.5 text-[11px] leading-5 text-muted">
            <span className="relative mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded border border-line bg-white has-[:checked]:border-ink has-[:checked]:bg-ink">
              <input
                type="checkbox"
                checked={terms}
                onChange={(event) => {
                  setTerms(event.target.checked)
                  setErrors((current) => {
                    const next = { ...current }
                    delete next.terms
                    return next
                  })
                }}
                className="peer absolute inset-0 cursor-pointer opacity-0"
              />
              <svg viewBox="0 0 10 8" className="hidden h-2.5 w-2.5 text-white peer-checked:block" fill="none" aria-hidden="true">
                <path d="M1 4 4 7 9 1" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span>
              {t('auth.terms')}{' '}
              <Link to="/info/terms" className="text-ink underline decoration-line underline-offset-2">
                {t('footer.terms')}
              </Link>
            </span>
          </label>
          {errors.terms && <p className="mt-1.5 text-[11px] text-danger">{errors.terms}</p>}
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? (
            <>
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" />
              {t('common.loading')}
            </>
          ) : (
            <>
              {t('auth.register')}
              <ArrowRight className="h-4 w-4 rtl-flip" />
            </>
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-[12px] text-muted">
        {t('auth.haveAccount')}{' '}
        <Link to="/auth/login" className="font-medium text-ink underline decoration-line underline-offset-4">
          {t('auth.signIn')}
        </Link>
      </p>
    </div>
  )
}
