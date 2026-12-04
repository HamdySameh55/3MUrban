import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowUpRight, Facebook, Mail, Music2, Phone, MapPin } from 'lucide-react'
import Logo from '../common/Logo'
import NewsletterForm from '../common/NewsletterForm'
import LanguageSwitcher from '../common/LanguageSwitcher'
import { STORE_EMAIL } from '../../config/site'

export default function Footer() {
  const { t } = useTranslation()
  const year = new Date().getFullYear()

  const shopLinks = [
    { label: t('footer.men'), to: '/categories/men' },
    { label: t('footer.accessories'), to: '/categories/accessories' },
    { label: t('footer.footwear'), to: '/categories/footwear' },
    { label: t('footer.newArrivals'), to: '/shop?sort=newest' },
    { label: t('footer.bestSellers'), to: '/shop?sort=popular' },
  ]

  const serviceLinks = [
    { label: t('footer.contact'), to: '/info/contact' },
    { label: t('footer.returns'), to: '/info/returns' },
    { label: t('footer.sizeGuide'), to: '/info/size-guide' },
    { label: t('footer.faq'), to: '/info/faq' },
  ]

  const aboutLinks = [
    { label: t('footer.ourStory'), to: '/info/about' },
  ]

  const legalLinks = [
    { label: t('footer.privacy'), to: '/info/privacy' },
    { label: t('footer.terms'), to: '/info/terms' },
  ]

  const socials = [
    { label: 'Facebook', href: 'https://www.facebook.com/share/196GQUqZa7/?mibextid=wwXIfr', Icon: Facebook },
    { label: 'TikTok', href: 'https://www.tiktok.com/@.3m_urban?_r=1&_t=ZS-9Bl9s8ymmX8', Icon: Music2 },
  ]

  return (
    <footer className="bg-ink text-white">
      <div className="container-luxe">
        <div className="grid gap-12 border-b border-white/10 py-14 lg:grid-cols-[1.1fr_2fr] lg:gap-20 lg:py-20">
          <div>
            <Logo light />
            <p className="mt-6 max-w-sm text-sm leading-7 text-white/50">
              {t('footer.made')} {t('brand.tagline')}
            </p>
            <div className="mt-7">
              <p className="mb-3 text-[9px] font-semibold uppercase tracking-[0.2em] text-white/40">
                {t('footer.newsletter')}
              </p>
              <NewsletterForm variant="dark" className="max-w-sm" />
            </div>
            <div className="mt-7">
              <p className="mb-3 text-[9px] font-semibold uppercase tracking-[0.2em] text-white/40">
                {t('footer.followUs')}
              </p>
              <div className="flex items-center gap-3">
                {socials.map(({ label, href, Icon }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    className="grid h-9 w-9 place-items-center rounded-full border border-white/15 text-white/70 transition hover:border-white/40 hover:text-white"
                    aria-label={label}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </a>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:gap-12">
            <div>
              <h3 className="mb-5 text-[9px] font-semibold uppercase tracking-[0.2em] text-white/40">
                {t('footer.shop')}
              </h3>
              <ul className="space-y-3">
                {shopLinks.map((link) => (
                  <li key={link.label}>
                    <Link to={link.to} className="text-[12px] text-white/65 transition-colors hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="mb-5 text-[9px] font-semibold uppercase tracking-[0.2em] text-white/40">
                {t('footer.customerService')}
              </h3>
              <ul className="space-y-3">
                {serviceLinks.map((link) => (
                  <li key={link.label}>
                    <Link to={link.to} className="text-[12px] text-white/65 transition-colors hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="mb-5 text-[9px] font-semibold uppercase tracking-[0.2em] text-white/40">
                {t('footer.about')}
              </h3>
              <ul className="space-y-3">
                {aboutLinks.map((link) => (
                  <li key={link.label}>
                    <Link to={link.to} className="text-[12px] text-white/65 transition-colors hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="mb-5 text-[9px] font-semibold uppercase tracking-[0.2em] text-white/40">
                {t('footer.legal')}
              </h3>
              <ul className="space-y-3">
                {legalLinks.map((link) => (
                  <li key={link.label}>
                    <Link to={link.to} className="text-[12px] text-white/65 transition-colors hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="grid gap-8 border-b border-white/10 py-8 sm:grid-cols-2 lg:grid-cols-[1fr_auto_1fr] lg:items-center">
          <div className="flex flex-col gap-2 text-[11px] text-white/45 sm:flex-row sm:items-center sm:gap-5">
            <a href={`mailto:${STORE_EMAIL}`} className="inline-flex items-center gap-2 transition hover:text-white">
              <Mail className="h-3.5 w-3.5" />
              {STORE_EMAIL}
            </a>
            <a href="tel:01006945921" className="inline-flex items-center gap-2 transition hover:text-white">
              <Phone className="h-3.5 w-3.5" />
              01006945921
            </a>
            <span className="inline-flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5" />
              {t('footer.location')}
            </span>
          </div>
          <LanguageSwitcher variant="dark" className="justify-self-start sm:justify-self-center" compact />
          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            <span className="me-1 text-[9px] uppercase tracking-[0.16em] text-white/35">
              {t('footer.payment')}
            </span>
            <span className="rounded border border-white/15 px-2 py-1 text-[8px] font-semibold tracking-[0.08em] text-white/50">
              Cash on Delivery
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-4 py-7 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[10px] text-white/35">{t('footer.rights', { year })}</p>
          <div className="flex items-center gap-5">

            <Link
              to="/info/privacy"
              className="text-[9px] uppercase tracking-[0.14em] text-white/35 transition hover:text-white"
            >
              {t('footer.privacy')}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}