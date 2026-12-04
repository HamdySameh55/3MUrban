import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, Languages, Mail, Wallet } from 'lucide-react'
import { useLanguage } from '../../contexts/LanguageContext'
import { useToast } from '../../contexts/ToastContext'
import { usePersistentState } from '../../hooks'
import { cn } from '../../utils'

export default function SettingsPage() {
  const { t } = useTranslation()
  const { language, setLanguage } = useLanguage()
  const { addToast } = useToast()
  const [emailUpdates, setEmailUpdates] = usePersistentState('3murban-email-updates', true)
  const [saving, setSaving] = useState(false)

  const handleSave = () => {
    setSaving(true)
    window.setTimeout(() => {
      setSaving(false)
      addToast(t('account.savedPreferences'), 'success')
    }, 450)
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-medium tracking-[-0.03em] text-ink">{t('account.settingsTitle')}</h2>
        <p className="mt-1.5 text-[12px] text-muted">{t('home.newsletter.body')}</p>
      </div>

      <div className="space-y-4">
        <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
          <div className="flex items-center gap-2.5">
            <Languages className="h-4 w-4 text-muted" strokeWidth={1.6} />
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
              {t('account.language')}
            </h3>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {[
              { id: 'en', label: 'English', note: 'LTR', sample: 'Modern fashion' },
              { id: 'ar', label: 'العربية', note: 'RTL', sample: 'أزياء عصرية' },
            ].map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setLanguage(option.id)}
                className={cn(
                  'flex items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-start transition',
                  language === option.id ? 'border-ink bg-canvas/70' : 'border-line bg-white hover:border-muted',
                )}
              >
                <span>
                  <span className="block text-[13px] font-medium text-ink">{option.label}</span>
                  <span className="mt-0.5 block text-[10px] text-muted">
                    {option.note} · {option.sample}
                  </span>
                </span>
                <span
                  className={cn(
                    'grid h-5 w-5 place-items-center rounded-full border',
                    language === option.id ? 'border-ink bg-ink text-white' : 'border-line',
                  )}
                >
                  {language === option.id && <Check className="h-3 w-3" />}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
          <div className="flex items-center gap-2.5">
            <Wallet className="h-4 w-4 text-muted" strokeWidth={1.6} />
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
              {t('account.currency')}
            </h3>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line px-4 py-3.5">
            <div>
              <p className="text-[13px] font-medium text-ink">EGP — Egyptian Pound (ج.م)</p>
              <p className="mt-0.5 text-[10px] text-muted">{t('checkout.mockNotice')}</p>
            </div>
            <span className="badge bg-sand text-muted">EGP</span>
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-muted" strokeWidth={1.6} />
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
                  {t('account.emailUpdates')}
                </h3>
              </div>
              <p className="mt-2 text-[11px] leading-5 text-muted">{t('account.emailUpdatesBody')}</p>
            </div>
            <button
              type="button"
              onClick={() => setEmailUpdates((current) => !current)}
              className={cn(
                'relative h-6 w-11 shrink-0 rounded-full transition-colors',
                emailUpdates ? 'bg-ink' : 'bg-line',
              )}
              role="switch"
              aria-checked={emailUpdates}
              aria-label={t('account.emailUpdates')}
            >
              <span
                className={cn(
                  'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all',
                  emailUpdates ? 'start-[22px]' : 'start-0.5',
                )}
              />
            </button>
          </div>
        </section>
      </div>

      <div className="flex justify-end">
        <button type="button" onClick={handleSave} disabled={saving} className="btn-primary btn-sm">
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
    </div>
  )
}
