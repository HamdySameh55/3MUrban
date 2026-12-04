import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

const LanguageContext = createContext(null)

export function LanguageProvider({ children }) {
  const { i18n } = useTranslation()
  const language = i18n.resolvedLanguage?.startsWith('ar') ? 'ar' : 'en'
  const isRTL = language === 'ar'

  useEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr'
    localStorage.setItem('3murban-language', language)
  }, [language, isRTL])

  const setLanguage = useCallback(
    async (nextLanguage) => {
      if (!['en', 'ar'].includes(nextLanguage)) return
      await i18n.changeLanguage(nextLanguage)
    },
    [i18n],
  )

  const toggleLanguage = useCallback(() => setLanguage(isRTL ? 'en' : 'ar'), [isRTL, setLanguage])

  const value = useMemo(
    () => ({ language, isRTL, dir: isRTL ? 'rtl' : 'ltr', setLanguage, toggleLanguage }),
    [language, isRTL, setLanguage, toggleLanguage],
  )

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export const useLanguage = () => {
  const context = useContext(LanguageContext)
  if (!context) throw new Error('useLanguage must be used inside LanguageProvider')
  return context
}
