import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowLeft } from 'lucide-react'

export default function NotFoundPage() {
  const { t } = useTranslation()
  const location = useLocation()
  const inAdmin = location.pathname.startsWith('/admin')

  return (
    <div className="container-luxe py-16 sm:py-24">
      <div className="mx-auto grid max-w-4xl items-center gap-10 lg:grid-cols-2">
        <div className="relative">
          <div className="aspect-[4/5] overflow-hidden rounded-[24px] bg-sand">
            <img
              src="/images/editorial.jpg"
              alt=""
              className="h-full w-full object-cover"
              loading="lazy"
            />
          </div>
          <span className="absolute -bottom-4 -end-2 rounded-2xl border border-line bg-canvas px-4 py-3 text-3xl font-medium tracking-[-0.04em] text-ink shadow-card sm:-end-6">
            {t('notFound.eyebrow')}
          </span>
        </div>

        <div>
          <p className="eyebrow mb-3">{t('notFound.eyebrow')}</p>
          <h1 className="text-3xl font-medium leading-[1.12] tracking-[-0.04em] text-ink sm:text-4xl">
            {t('notFound.title')}
          </h1>
          <p className="mt-4 max-w-md text-sm leading-7 text-muted">{t('notFound.body')}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to={inAdmin ? '/admin' : '/'} className="btn-primary">
              <ArrowLeft className="h-4 w-4 rtl-flip" />
              {inAdmin ? t('admin.backToDashboard') : t('notFound.cta')}
            </Link>
            <Link to="/shop" className="btn-secondary">
              {t('nav.shop')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
