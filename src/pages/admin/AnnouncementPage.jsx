import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { Check, X, Save, Edit, Moon, Sun } from 'lucide-react'
import { cn } from '../../utils'
import { usePersistentState } from '../../hooks'

export default function AdminAnnouncementPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [isEnglish, setIsEnglish] = useState(true)
  const [englishText, setEnglishText] = usePersistentState('3murban-announcement-en', '')
  const [arabicText, setArabicText] = usePersistentState('3murban-announcement-ar', '')
  const [visible, setVisible] = usePersistentState('3murban-announcement-visible', true)
  const [saving, setSaving] = useState(false)

  // Initialize from existing translations if no custom text set
  useState(() => {
    if (englishText === '' && arabicText === '') {
      // Load from i18n as fallback
      const en = t('announcement', 0, { lng: 'en' })
      const ar = t('announcement', 0, { lng: 'ar' })
      // We'll just use the defaults from localStorage or empty
    }
  }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      // Save both languages
      setEnglishText(englishText.trim())
      setArabicText(arabicText.trim())
      setVisible(visible)
      addToast(t('admin.announcementSaved'), 'success')
    } catch {
      addToast(t('common.somethingWentWrong'), 'error')
    } finally {
      setSaving(false)
    }
  }

  const toggleLanguage = () => setIsEnglish((prev) => !prev)

  return (
    <div className="space-y-6">
      <div className="admin-card py-8">
        <h3 className="mb-6 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
          {t('admin.announcementBar')}
        </h3>

        <form className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-[10px] font-medium uppercase tracking-[0.1em] text-muted mb-2">
              {t('admin.language')}
            </label>
            <div className="space-y-2">
              <label
                key="en"
                className={cn(
                  'flex cursor-pointer items-center gap-2 rounded-lg border border-line px-3 py-2 text-[10px] font-medium text-muted transition hover:border-accent hover:text-accent',
                  isEnglish ? 'border-accent text-accent' : 'border-muted text-ink',
                )}
              >
                <span>{t('admin.english')}</span>
                <input
                  type="radio"
                  name="language"
                  value="en"
                  checked={isEnglish}
                  onChange={() => toggleLanguage()}
                  className="peer absolute inset-0 cursor-pointer opacity-0"
                />
                <span className="peer-checked:bg-accent peer-checked:text-white transition" />
              </label>
              <label
                key="ar"
                className={cn(
                  'flex cursor-pointer items-center gap-2 rounded-lg border border-line px-3 py-2 text-[10px] font-medium text-muted transition hover:border-accent hover:text-accent',
                  !isEnglish ? 'border-accent text-accent' : 'border-muted text-ink',
                )}
              >
                <span>{t('admin.arabic')}</span>
                <input
                  type="radio"
                  name="language"
                  value="ar"
                  checked={!isEnglish}
                  onChange={() => toggleLanguage()}
                  className="peer absolute inset-0 cursor-pointer opacity-0"
                />
                <span className="peer-checked:bg-accent peer-checked:text-white transition" />
              </label>
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[10px] font-medium uppercase tracking-[0.1em] text-muted mb-2">
              {t('admin.announcementText')}
            </label>
            <textarea
              value={isEnglish ? englishText : arabicText}
              onChange={(event) =>
                isEnglish ? setEnglishText(event.target.value) : setArabicText(event.target.value)
              }
              dir={isEnglish ? 'ltr' : 'rtl'}
              rows={3}
              className={cn(
                'w-full rounded-border px-3 py-2 text-[12px] text-ink placeholder:text-muted transition',
                'bg-canvas/50',
              )}
              placeholder={t('admin.enterAnnouncement')}
            />
          </div>

          <div>
            <label className="block text-[10px] font-medium uppercase tracking-[0.1em] text-muted mb-2">
              {t('admin.visible')}
            </label>
            <div className="space-y-2">
              <label
                key="visible-yes"
                className={cn(
                  'flex cursor-pointer items-center gap-2 rounded-lg border border-line px-3 py-2 text-[10px] font-medium text-muted transition hover:border-accent hover:text-accent',
                  visible ? 'border-accent text-accent' : 'border-muted text-ink',
                )}
              >
                {t('admin.yes')}
                <input
                  type="radio"
                  name="visibility"
                  value="true"
                  checked={visible}
                  onChange={() => setVisible(true)}
                  className="peer absolute inset-0 cursor-pointer opacity-0"
                />
                <span className="peer-checked:bg-accent peer-checked:text-white transition" />
              </label>
              <label
                key="visible-no"
                className={cn(
                  'flex cursor-pointer items-center gap-2 rounded-lg border border-line px-3 py-2 text-[10px] font-medium text-muted transition hover:border-accent hover:text-accent',
                  !visible ? 'border-accent text-accent' : 'border-muted text-ink',
                )}
              >
                {t('admin.no')}
                <input
                  type="radio"
                  name="visibility"
                  value="false"
                  checked={!visible}
                  onChange={() => setVisible(false)}
                  className="peer absolute inset-0 cursor-pointer opacity-0"
                />
                <span className="peer-checked:bg-accent peer-checked:text-white transition" />
              </label>
            </div>
          </div>
        </form>

        <div className="mt-6 pt-6 border-t border-line">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="w-full rounded-border px-4 py-2 text-[10px] font-medium uppercase tracking-[0.1em] text-white bg-accent hover:bg-accent/90 transition disabled:bg-accent/50 disabled:cursor-not-allowed"
          >
            {saving ? (
              <>
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent me-2" />
                {t('common.saving')}
              </>
            ) : (
              <>
                <Save className="h-3.5 w-3.5 me-2" />
                {t('admin.save')}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}