import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { useLanguage } from '../../contexts/LanguageContext'
import { formatDate, isValidEmail, isValidPhone } from '../../utils'
import FormField from '../../components/forms/FormField'
import Input from '../../components/forms/Input'
import StatusBadge from '../../components/common/StatusBadge'

export default function ProfilePage() {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const { user, updateProfile } = useAuth()
  const { addToast } = useToast()

  const [form, setForm] = useState({
    name: user.name || '',
    email: user.email || '',
    phone: user.phone || '',
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const next = {}
    if (!form.name.trim()) next.name = t('auth.nameRequired')
    if (!isValidEmail(form.email)) next.email = t('auth.invalidEmail')
    if (form.phone && !isValidPhone(form.phone)) next.phone = t('checkout.validationPhone')
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setSaving(true)
    try {
      await updateProfile({ name: form.name.trim(), email: form.email.trim().toLowerCase(), phone: form.phone })
      addToast(t('account.saved'), 'success')
    } catch {
      addToast(t('common.somethingWentWrong'), 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-medium tracking-[-0.03em] text-ink">{t('account.profileTitle')}</h2>
        <p className="mt-1.5 text-[12px] text-muted">{t('account.profileSubtitle')}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <form onSubmit={handleSubmit} className="rounded-2xl border border-line bg-white p-5 sm:p-6" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label={t('account.fullName')} htmlFor="profile-name" error={errors.name} className="sm:col-span-2">
              <Input
                id="profile-name"
                value={form.name}
                onChange={(event) => update('name', event.target.value)}
                error={errors.name}
                autoComplete="name"
              />
            </FormField>
            <FormField label={t('account.email')} htmlFor="profile-email" error={errors.email}>
              <Input
                id="profile-email"
                type="email"
                value={form.email}
                onChange={(event) => update('email', event.target.value)}
                error={errors.email}
                autoComplete="email"
              />
            </FormField>
            <FormField label={t('account.phone')} htmlFor="profile-phone" error={errors.phone}>
              <Input
                id="profile-phone"
                type="tel"
                value={form.phone}
                onChange={(event) => update('phone', event.target.value)}
                error={errors.phone}
                autoComplete="tel"
              />
            </FormField>
          </div>
          <div className="mt-5 flex justify-end">
            <button type="submit" disabled={saving} className="btn-primary btn-sm">
              {saving ? (
                <>
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" />
                  {t('common.loading')}
                </>
              ) : (
                t('account.saveChanges')
              )}
            </button>
          </div>
        </form>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-line bg-white p-5">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
              {t('account.profile')}
            </h3>
            <dl className="mt-4 space-y-3.5 text-[12px]">
              <div>
                <dt className="text-[9px] uppercase tracking-[0.12em] text-muted">{t('account.dateJoined')}</dt>
                <dd className="mt-1 text-ink">{formatDate(user.joined, language)}</dd>
              </div>
              <div>
                <dt className="text-[9px] uppercase tracking-[0.12em] text-muted">{t('account.accountStatus')}</dt>
                <dd className="mt-1.5">
                  <StatusBadge status={user.status || 'active'} />
                </dd>
              </div>
            </dl>
          </div>
          <div className="rounded-2xl border border-line bg-canvas/60 p-5">
            <p className="text-[11px] leading-6 text-muted">
              {t('home.newsletter.privacy')}
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}
