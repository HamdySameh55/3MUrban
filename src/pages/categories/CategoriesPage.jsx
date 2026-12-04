import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { useProducts } from '../../contexts/ProductsContext'
import { useLanguage } from '../../contexts/LanguageContext'
import Breadcrumbs from '../../components/common/Breadcrumbs'
import Reveal from '../../components/common/Reveal'
import CategoryCard from '../../components/products/CategoryCard'

export default function CategoriesPage() {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const { categories, loading } = useProducts()

  const sorted = [...categories].sort((a, b) => (a.order || 0) - (b.order || 0))

  return (
    <div>
      <div className="container-luxe py-7 sm:py-10">
        <Breadcrumbs
          items={[{ label: t('nav.home'), to: '/' }, { label: t('nav.categories') }]}
          className="mb-7"
        />
        <div className="max-w-3xl">
          <p className="eyebrow mb-3">{t('home.categories.eyebrow')}</p>
          <h1 className="page-heading text-balance sm:text-5xl">{t('home.categories.title')}</h1>
          <p className="mt-4 max-w-xl text-sm leading-7 text-muted">{t('home.categories.subtitle')}</p>
        </div>
      </div>

      <div className="container-luxe pb-16 sm:pb-20">
        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="skeleton aspect-[3/4] rounded-2xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {sorted.map((category, index) => (
              <Reveal key={category.id} delay={index * 70}>
                <CategoryCard category={category} />
              </Reveal>
            ))}
          </div>
        )}
      </div>

      <section className="border-t border-line">
        <div className="container-luxe grid items-center gap-8 py-14 sm:py-20 lg:grid-cols-2 lg:gap-16">
          <Reveal>
            <div className="relative aspect-[5/4] overflow-hidden rounded-2xl bg-sand">
              <img
                src="/images/editorial.jpg"
                alt=""
                className="h-full w-full object-cover"
                loading="lazy"
              />
            </div>
          </Reveal>
          <Reveal delay={100}>
            <p className="eyebrow mb-4">{t('home.story.eyebrow')}</p>
            <h2 className="section-title max-w-lg text-balance">{t('home.story.title')}</h2>
            <p className="mt-5 max-w-xl text-sm leading-8 text-muted">{t('home.story.body')}</p>
            <Link
              to="/info/about"
              className="link-underline mt-7 inline-flex text-[11px] font-semibold uppercase tracking-[0.14em] text-ink"
            >
              {t('home.story.cta')}
              <ArrowRight className="h-3.5 w-3.5 rtl-flip" />
            </Link>
          </Reveal>
        </div>
      </section>

      <section className="section-space">
        <div className="container-luxe">
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { title: t('footer.newArrivals'), body: t('home.newArrivals.subtitle'), to: '/shop?sort=newest' },
              { title: t('footer.bestSellers'), body: t('home.bestSellers.subtitle'), to: '/shop?sort=popular' },
              {
                title: t('shop.title'),
                body: t('shop.subtitle'),
                to: '/shop',
              },
            ].map((item) => (
              <Link
                key={item.title}
                to={item.to}
                className="group flex items-start justify-between gap-4 rounded-2xl border border-line bg-white p-6 transition hover:border-ink"
              >
                <div>
                  <h3 className="text-lg font-medium tracking-[-0.02em] text-ink">{item.title}</h3>
                  <p className="mt-2 max-w-[14rem] text-[11px] leading-5 text-muted">{item.body}</p>
                </div>
                <ArrowUpRight className="h-5 w-5 shrink-0 text-muted transition group-hover:text-ink rtl-flip" />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
