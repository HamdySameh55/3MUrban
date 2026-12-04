import { useTranslation } from 'react-i18next'
import { useLanguage } from '../../contexts/LanguageContext'
import { cn } from '../../utils'

export default function LanguageSwitcher({ variant = 'light', compact = false, className }) {
  const { language, setLanguage } = useLanguage()
  const { t } = useTranslation()

  return (
    <div
      className={cn(
        'inline-flex items-center rounded-full border p-0.5 text-[10px] font-semibold uppercase tracking-[0.08em]',
        variant === 'dark' ? 'border-white/20' : 'border-line',
        className,
      )}
      aria-label={t('aria.changeLanguage')}
    >
      <button
        type="button"
        onClick={() => setLanguage('en')}
        className={cn(
          'rounded-full px-2.5 py-1.5 transition',
          language === 'en'
            ? variant === 'dark'
              ? 'bg-white text-ink'
              : 'bg-ink text-white'
            : variant === 'dark'
              ? 'text-white/60 hover:text-white'
              : 'text-muted hover:text-ink',
          compact && 'px-2 py-1',
        )}
        aria-pressed={language === 'en'}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLanguage('ar')}
        className={cn(
          'rounded-full px-2.5 py-1.5 transition',
          language === 'ar'
            ? variant === 'dark'
              ? 'bg-white text-ink'
              : 'bg-ink text-white'
            : variant === 'dark'
              ? 'text-white/60 hover:text-white'
              : 'text-muted hover:text-ink',
          compact && 'px-2 py-1',
        )}
        aria-pressed={language === 'ar'}
      >
        ع
      </button>
    </div>
  )
}
