import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  ArrowRight,
  HelpCircle,
  Mail,
  RefreshCw,
  Ruler,
  Shield,
  Sparkles,
} from 'lucide-react'
import { cn } from '../../utils'
import Breadcrumbs from '../../components/common/Breadcrumbs'
import ContactForm from '../../components/contact/ContactForm'
import { STORE_EMAIL, STORE_PHONE } from '../../config/site'
import NotFoundPage from '../NotFoundPage'

const pages = [
  { slug: 'about', titleKey: 'aboutTitle', introKey: 'aboutIntro', bodyKey: 'aboutBody', Icon: Sparkles },
  { slug: 'contact', titleKey: 'contactTitle', introKey: 'contactIntro', bodyKey: 'contactBody', Icon: Mail },
  { slug: 'returns', titleKey: 'returnsTitle', introKey: 'returnsIntro', bodyKey: 'returnsBody', Icon: RefreshCw },
  {
    slug: 'size-guide',
    titleKey: 'sizeGuideTitle',
    introKey: 'sizeGuideIntro',
    bodyKey: 'sizeGuideBody',
    Icon: Ruler,
  },
  { slug: 'faq', titleKey: 'faqTitle', introKey: 'faqIntro', bodyKey: 'faqBody', Icon: HelpCircle },
  { slug: 'privacy', titleKey: 'privacyTitle', introKey: 'privacyIntro', bodyKey: 'privacyBody', Icon: Shield },
  { slug: 'terms', titleKey: 'termsTitle', introKey: 'termsIntro', bodyKey: 'termsBody', Icon: Shield },
]

const renderInfoBody = (text) => {
  const blocks = String(text || '')
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean)

  return blocks.map((block, index) => {
    const heading = block.match(/^##\s+(.*)$/)
    if (heading) {
      return (
        <h2
          key={index}
          className={
            index === 0
              ? 'mt-0 text-xl font-medium tracking-[-0.02em] text-ink'
              : 'mt-10 text-xl font-medium tracking-[-0.02em] text-ink'
          }
        >
          {heading[1]}
        </h2>
      )
    }

    const lines = block.split('\n').map((line) => line.trim()).filter(Boolean)
    if (lines[0]?.startsWith('- ')) {
      return (
        <ul key={index} className="list-disc space-y-2 pl-5 text-[14px] leading-8 text-muted">
          {lines.map((line, lineIndex) => (
            <li key={lineIndex}>{line.replace(/^- /, '')}</li>
          ))}
        </ul>
      )
    }

    return <p key={index} className="text-[14px] leading-8 text-muted">{lines.join(' ')}</p>
  })
}

export default function InfoPage() {
  const { slug } = useParams()
  const { t } = useTranslation()
  const page = pages.find((item) => item.slug === slug)

  if (!page) return <NotFoundPage />

  return (
    <div>
      <div className="container-luxe py-7 sm:py-10">
        <Breadcrumbs
          items={[{ label: t('nav.home'), to: '/' }, { label: t(`info.${page.titleKey}`) }]}
          className="mb-8"
        />

        <div className="grid gap-10 lg:grid-cols-[240px_1fr] lg:gap-16">
          <aside>
            <div className="sticky top-28">
              <p className="mb-4 text-[9px] font-semibold uppercase tracking-[0.18em] text-muted">
                {t('footer.help')}
              </p>
              <nav className="no-scrollbar flex gap-1 overflow-x-auto lg:flex-col">
                {pages.map((item) => {
                  const active = item.slug === slug
                  return (
                    <Link
                      key={item.slug}
                      to={`/info/${item.slug}`}
                      className={cn(
                        'flex shrink-0 items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-[12px] transition',
                        active ? 'bg-white font-medium text-ink shadow-sm' : 'text-muted hover:bg-white/60 hover:text-ink',
                      )}
                    >
                      <item.Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
                      <span className="whitespace-nowrap">{t(`info.${item.titleKey}`)}</span>
                    </Link>
                  )
                })}
              </nav>
            </div>
          </aside>

          <article className="min-w-0">
            <div className="max-w-2xl">
              <p className="eyebrow mb-3">{t('info.infoEyebrow')}</p>
              <h1 className="text-3xl font-medium leading-[1.1] tracking-[-0.04em] text-ink sm:text-4xl lg:text-5xl">
                {t(`info.${page.titleKey}`)}
              </h1>
              <p className="mt-5 text-lg font-light leading-8 text-ink/75">{t(`info.${page.introKey}`)}</p>
            </div>

            <div className="mt-9 grid gap-8 border-t border-line pt-9 lg:grid-cols-[1.4fr_1fr]">
              <div className="space-y-5 text-[14px] leading-8 text-muted">
                {renderInfoBody(t(`info.${page.bodyKey}`))}
                {slug === 'about' && (
                  <p>
                    {t('home.story.body')}
                  </p>
                )}
                {slug === 'size-guide' && (
                  <Link to="/shop" className="btn-primary btn-sm">
                    {t('info.cta')}
                    <ArrowRight className="h-3.5 w-3.5 rtl-flip" />
                  </Link>
                )}
              </div>

              {slug === 'about' && (
                <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-sand">
                  <img
                    src="/images/store.jpg"
                    alt=""
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                </div>
              )}
            </div>

            {slug === 'contact' ? (
              <>
                <ContactForm />
                <div className="mt-8 rounded-2xl border border-line bg-white p-6 sm:p-7">
                  <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-accent">
                        {t('info.contactTitle')}
                      </p>
                      <p className="mt-2 text-lg font-medium tracking-[-0.02em] text-ink">{t('info.contactIntro')}</p>
                      <p className="mt-1 text-[12px] leading-6 text-muted">
                        {t('info.contactBody')}
                      </p>
                      <a
                        href={`mailto:${STORE_EMAIL}`}
                        className="mt-3 inline-block text-[12px] font-semibold uppercase tracking-[0.12em] text-ink underline decoration-line underline-offset-4 transition hover:text-accent"
                      >
                        {t('info.supportEmail', { email: STORE_EMAIL })}
                      </a>
                    </div>
                    <a href={`tel:${STORE_PHONE}`} className="btn-secondary btn-sm shrink-0">
                      {t('info.supportPhone', { phone: STORE_PHONE })}
                    </a>
                  </div>
                </div>
              </>
            ) : (
              <div className="mt-10 flex flex-col gap-4 rounded-2xl bg-sand p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
                <div>
                  <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-accent">
                    {t('info.contactTitle')}
                  </p>
                  <p className="mt-2 text-lg font-medium tracking-[-0.02em] text-ink">{t('info.contactIntro')}</p>
                  <p className="mt-1 text-[12px] text-muted">
                    01006945921
                  </p>
                </div>
                <Link to="/info/contact" className="btn-primary btn-sm shrink-0">
                  {t('info.contactTitle')}
                  <ArrowRight className="h-3.5 w-3.5 rtl-flip" />
                </Link>
              </div>
            )}
          </article>
        </div>
      </div>
    </div>
  )
}
