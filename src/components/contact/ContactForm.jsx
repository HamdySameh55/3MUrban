import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, Send } from 'lucide-react'
import { isValidEmail } from '../../utils'
import FormField from '../forms/FormField'
import Input, { Textarea } from '../forms/Input'
import { sendContactMessage } from '../../services/contactService'

const EMPTY_FORM = { name: '', email: '', subject: '', message: '' }

export default function ContactForm() {
  const { t } = useTranslation()
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('idle')
  const sendingRef = useRef(false)

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
    if (status === 'error') setStatus('idle')
  }

  const validate = () => {
    const next = {}
    if (!form.name.trim()) next.name = t('info.contactForm.required')
    if (!form.email.trim()) next.email = t('info.contactForm.required')
    else if (!isValidEmail(form.email)) next.email = t('info.contactForm.invalidEmail')
    if (!form.message.trim()) next.message = t('info.contactForm.required')
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (sendingRef.current) return
    if (!validate()) return

    sendingRef.current = true
    setStatus('sending')
    try {
      await sendContactMessage(form)
      setForm(EMPTY_FORM)
      setErrors({})
      setStatus('success')
    } catch {
      // Keep the customer's input so they can retry without retyping.
      setStatus('error')
    } finally {
      sendingRef.current = false
    }
  }

  if (status === 'success') {
    return (
      <section
        className="mt-10 max-w-2xl rounded-2xl border border-line bg-white p-5 sm:p-6"
        role="status"
      >
        <span className="grid h-10 w-10 place-items-center rounded-full bg-[#E9F0EA] text-success">
          <Check className="h-5 w-5" strokeWidth={1.8} />
        </span>
        <h2 className="mt-4 text-lg font-medium tracking-[-0.02em] text-ink">
          {t('info.contactForm.successTitle')}
        </h2>
        <p className="mt-2 text-[12px] leading-6 text-muted">{t('info.contactForm.successBody')}</p>
        <button type="button" onClick={() => setStatus('idle')} className="btn-secondary btn-sm mt-5">
          {t('info.contactForm.sendAnother')}
        </button>
      </section>
    )
  }

  return (
    <section className="mt-10 max-w-2xl rounded-2xl border border-line bg-white p-5 sm:p-6">
      <p className="eyebrow mb-3">{t('info.contactForm.eyebrow')}</p>
      <h2 className="text-lg font-medium tracking-[-0.02em] text-ink">
        {t('info.contactForm.title')}
      </h2>
      <p className="mt-2 text-[12px] leading-6 text-muted">{t('info.contactForm.intro')}</p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label={t('info.contactForm.name')}
            htmlFor="contact-name"
            required
            error={errors.name}
          >
            <Input
              id="contact-name"
              value={form.name}
              onChange={(event) => update('name', event.target.value)}
              error={Boolean(errors.name)}
              autoComplete="name"
              aria-invalid={Boolean(errors.name)}
            />
          </FormField>
          <FormField
            label={t('info.contactForm.email')}
            htmlFor="contact-email"
            required
            error={errors.email}
          >
            <Input
              id="contact-email"
              type="email"
              value={form.email}
              onChange={(event) => update('email', event.target.value)}
              error={Boolean(errors.email)}
              autoComplete="email"
              aria-invalid={Boolean(errors.email)}
            />
          </FormField>
        </div>

        <FormField label={t('info.contactForm.subject')} htmlFor="contact-subject">
          <Input
            id="contact-subject"
            value={form.subject}
            onChange={(event) => update('subject', event.target.value)}
            placeholder={t('info.contactForm.subjectPlaceholder')}
          />
        </FormField>

        <FormField
          label={t('info.contactForm.message')}
          htmlFor="contact-message"
          required
          error={errors.message}
        >
          <Textarea
            id="contact-message"
            value={form.message}
            onChange={(event) => update('message', event.target.value)}
            error={Boolean(errors.message)}
            placeholder={t('info.contactForm.messagePlaceholder')}
            aria-invalid={Boolean(errors.message)}
            rows={6}
          />
        </FormField>

        {status === 'error' && (
          <div
            role="alert"
            className="rounded-xl border border-danger/20 bg-danger/5 px-4 py-3 text-[12px] leading-5 text-danger"
          >
            {t('info.contactForm.error')}
          </div>
        )}

        <button type="submit" disabled={status === 'sending'} className="btn-primary btn-sm">
          {status === 'sending' ? (
            <>
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" />
              {t('info.contactForm.sending')}
            </>
          ) : (
            <>
              {t('info.contactForm.send')}
              <Send className="h-3.5 w-3.5 rtl-flip" />
            </>
          )}
        </button>
      </form>
    </section>
  )
}
