import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { X, ArrowRight } from 'lucide-react'
import { cn } from '../../utils'
import { cmsService } from '../../services/cmsService'
import api from '../../services/api'

export default function AnnouncementBar() {
  const { t, i18n } = useTranslation()
  const [visible, setVisible] = useState(true)
  const [messages, setMessages] = useState([])
  const [index, setIndex] = useState(0)
  const [loading, setLoading] = useState(true)

  const lang = i18n.language === 'ar' ? 'ar' : 'en'

  useEffect(() => {
    let isMounted = true
    cmsService.getHomepageContent()
      .then((data) => {
        if (!isMounted) return
        if (data?.tickerEnabled && Array.isArray(data.announcements) && data.announcements.length > 0) {
          const msgs = data.announcements.map((a) =>
            lang === 'ar' ? a.messageAr : a.messageEn
          ).filter(Boolean)
          setMessages(msgs)
        } else {
          setMessages([])
        }
      })
      .catch(() => {
        if (isMounted) setMessages([])
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })
    return () => { isMounted = false }
  }, [lang])

  useEffect(() => {
    if (messages.length < 2) return undefined
    const timer = window.setInterval(() => setIndex((c) => (c + 1) % messages.length), 5200)
    return () => window.clearInterval(timer)
  }, [messages.length])

  if (loading || !visible || messages.length === 0) return null

  return (
    <div className="relative bg-ink text-white">
      <div className="container-luxe flex h-9 items-center justify-center">
        <div className="relative flex h-full flex-1 items-center justify-center overflow-hidden">
          {messages.map((message, messageIndex) => (
            <Link
              key={messageIndex}
              to="/shop"
              className={cn(
                'absolute inset-0 flex items-center justify-center gap-2 text-center text-[9px] font-medium uppercase tracking-[0.16em] transition-all duration-500 sm:text-[10px]',
                messageIndex === index ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0',
              )}
              tabIndex={messageIndex === index ? 0 : -1}
            >
              <span>{message}</span>
              <ArrowRight className="hidden h-3 w-3 text-accent-light sm:block rtl-flip" />
            </Link>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setVisible(false)}
          className="absolute end-5 rounded-full p-1 text-white/50 transition hover:text-white"
          aria-label={t('common.close')}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}