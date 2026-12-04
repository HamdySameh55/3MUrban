import { Link } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowRight, ArrowUpRight, RefreshCw } from 'lucide-react'
import { useLanguage } from '../../contexts/LanguageContext'
import { useProducts } from '../../contexts/ProductsContext'
import { cmsService } from '../../services/cmsService'
import ProductCard from '../../components/products/ProductCard'
import CategoryCard from '../../components/products/CategoryCard'
import SectionHeading from '../../components/common/SectionHeading'
import Reveal from '../../components/common/Reveal'
import NewsletterForm from '../../components/common/NewsletterForm'
import { ProductCardSkeleton } from '../../components/products/ProductGrid'

export default function HomePage() {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const { products, categories, loading, error, refresh } = useProducts()
  const [heroSlides, setHeroSlides] = useState([])
  const [heroLoading, setHeroLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    cmsService.getHomepageContent()
      .then((data) => {
        if (isMounted && Array.isArray(data?.heroSlides) && data.heroSlides.length > 0) {
          setHeroSlides(data.heroSlides)
        }
      })
      .catch(() => {})
      .finally(() => { if (isMounted) setHeroLoading(false) })
    return () => { isMounted = false }
  }, [])

  const activeHero = heroSlides.length > 0 ? heroSlides[0] : null

  const newArrivals = [...products]
    .filter((product) => product.isNew)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 4)

  const bestSellers = [...products].sort((a, b) => b.sold - a.sold).slice(0, 4)
  const featuredCategories = categories.filter((category) => category.featured).slice(0, 4)

  if (error) {
    return (
      <div className="container-luxe py-24 text-center">
        <p className="text-lg text-ink">{t('common.somethingWentWrong')}</p>
        <button type="button" onClick={refresh} className="btn-secondary mt-6">
          <RefreshCw className="h-4 w-4" />
          {t('common.tryAgain')}
        </button>
      </div>
    )
  }

  return (
    <div>
      <section className="relative overflow-hidden">
        <div className="container-luxe">
          <div className="grid items-center gap-10 pb-12 pt-8 sm:pb-16 lg:grid-cols-[0.92fr_1.08fr] lg:gap-16 lg:pb-20 lg:pt-12">
            <div className="relative z-10 order-2 lg:order-1">
              <Reveal>
                <p className="eyebrow mb-5">{activeHero ? (language === 'ar' ? activeHero.titleAr : activeHero.titleEn) : t('home.hero.eyebrow')}</p>
                <h1 className="display-title max-w-xl text-balance">{activeHero ? (language === 'ar' ? activeHero.titleAr : activeHero.titleEn) : t('home.hero.title')}</h1>
                <p className="mt-6 max-w-md text-[14px] leading-7 text-muted sm:text-[15px]">
                  {activeHero ? (language === 'ar' ? activeHero.subtitleAr : activeHero.subtitleEn) || t('home.hero.subtitle') : t('home.hero.subtitle')}
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link to={activeHero?.ctaUrl || '/shop'} className="btn-primary">
                    {activeHero ? (language === 'ar' ? activeHero.ctaTextAr : activeHero.ctaTextEn) || t('home.hero.cta') : t('home.hero.cta')}
                    <ArrowRight className="h-4 w-4 rtl-flip" />
                  </Link>
                  <Link
                    to="/shop?sort=newest"
                    className="link-underline px-2 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink"
                  >
                    {t('home.hero.secondary')}
                  </Link>
                </div>

                <div className="mt-6 h-px w-16 bg-line" />
              </Reveal>
            </div>

            <Reveal delay={120} className="order-1 lg:order-2">
              <div className="relative">
                <div className="absolute -start-5 top-8 hidden h-24 w-24 rounded-full border border-line sm:block" />
                <div className="relative aspect-[4/5] overflow-hidden rounded-[28px] bg-sand shadow-soft sm:aspect-[5/5.4]">
                  <img
                    src={activeHero?.imageUrl || '/images/hero.jpg'}
                    alt={activeHero ? (language === 'ar' ? activeHero.titleAr : activeHero.titleEn) : t('home.hero.imageAlt')}
                    className="h-full w-full object-cover"
                    onError={(e) => { e.currentTarget.src = '/images/hero.jpg' }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/20 via-transparent to-transparent" />
                  <div className="absolute start-4 top-4 rounded-full border border-white/40 bg-white/15 px-3 py-1.5 text-[8px] font-semibold uppercase tracking-[0.18em] text-white backdrop-blur-md sm:start-6 sm:top-6">
                    {t('home.hero.eyebrow')}
                  </div>
                  <Link
                    to="/categories/women"
                    className="group absolute bottom-4 end-4 w-[210px] rounded-2xl border border-white/50 bg-white/90 p-4 shadow-card backdrop-blur-md transition hover:bg-white sm:bottom-6 sm:end-6 sm:w-[240px] sm:p-5"
                  >
                    <p className="text-[8px] font-semibold uppercase tracking-[0.18em] text-accent">
                      {t('home.hero.floatingLabel')}
                    </p>
                    <div className="mt-2 flex items-end justify-between gap-2">
                      <div>
                        <p className="text-lg font-medium tracking-[-0.03em] text-ink">
                          {t('home.hero.floatingTitle')}
                        </p>
                        <p className="mt-1 text-[10px] leading-4 text-muted">
                          {t('home.hero.floatingBody')}
                        </p>
                      </div>
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink text-white transition-transform group-hover:rotate-45">
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="section-space">
        <div className="container-luxe">
          <SectionHeading
            eyebrow={t('home.categories.eyebrow')}
            title={t('home.categories.title')}
            subtitle={t('home.categories.subtitle')}
            action={t('common.viewAll')}
            actionTo="/categories"
          />
          <div className="mt-9 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {featuredCategories.map((category, index) => (
              <Reveal key={category.id} delay={index * 70}>
                <CategoryCard category={category} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section-space bg-white/50">
        <div className="container-luxe">
          <SectionHeading
            eyebrow={t('home.newArrivals.eyebrow')}
            title={t('home.newArrivals.title')}
            subtitle={t('home.newArrivals.subtitle')}
            action={t('home.newArrivals.cta')}
            actionTo="/shop?sort=newest"
          />
          <div className="mt-9 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
            {loading
              ? Array.from({ length: 4 }).map((_, index) => <ProductCardSkeleton key={index} />)
              : newArrivals.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        </div>
      </section>

      <section className="section-space">
        <div className="container-luxe">
          <Reveal>
            <div className="relative min-h-[520px] overflow-hidden rounded-[28px] bg-ink sm:min-h-[580px]">
              <img
                src="/images/promo.jpg"
                alt={t('home.promo.imageAlt')}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/15 to-transparent sm:bg-gradient-to-r sm:from-ink/75 sm:via-ink/20 sm:to-transparent" />
              <div className="absolute inset-x-0 bottom-0 max-w-xl p-6 sm:p-10 lg:p-14">
                <p className="mb-3 text-[9px] font-semibold uppercase tracking-[0.2em] text-white/60">
                  {t('home.promo.eyebrow')}
                </p>
                <h2 className="text-3xl font-medium leading-[1.1] tracking-[-0.04em] text-white sm:text-4xl lg:text-5xl">
                  {t('home.promo.title')}
                </h2>
                <p className="mt-4 max-w-md text-[13px] leading-7 text-white/65">{t('home.promo.subtitle')}</p>
                <Link to="/shop" className="btn-light mt-7">
                  {t('home.promo.cta')}
                  <ArrowRight className="h-4 w-4 rtl-flip" />
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section-space bg-white/50">
        <div className="container-luxe">
          <SectionHeading
            eyebrow={t('home.bestSellers.eyebrow')}
            title={t('home.bestSellers.title')}
            subtitle={t('home.bestSellers.subtitle')}
            action={t('home.bestSellers.cta')}
            actionTo="/shop?sort=popular"
          />
          <div className="mt-9 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
            {loading
              ? Array.from({ length: 4 }).map((_, index) => <ProductCardSkeleton key={index} />)
              : bestSellers.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        </div>
      </section>

      <section className="section-space">
        <div className="container-luxe grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
          <Reveal>
            <div className="relative">
              <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-sand">
                <img
                  src="/images/store.jpg"
                  alt={t('home.story.imageAlt')}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              </div>
              <div className="absolute -bottom-6 end-5 hidden rounded-2xl border border-line bg-canvas px-5 py-4 shadow-card sm:block">
                <p className="text-[9px] uppercase tracking-[0.16em] text-accent">{t('home.story.eyebrow')}</p>
                <p className="mt-1 text-sm font-medium text-ink">{t('home.story.title')}</p>
              </div>
            </div>
          </Reveal>
          <Reveal delay={100}>
            <p className="eyebrow mb-4">{t('home.story.eyebrow')}</p>
            <h2 className="section-title max-w-lg text-balance">{t('home.story.title')}</h2>
            <p className="mt-5 max-w-xl text-sm leading-8 text-muted">{t('home.story.body')}</p>
            <Link to="/info/about" className="link-underline mt-7 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink">
              {t('home.story.cta')}
              <ArrowRight className="h-3.5 w-3.5 rtl-flip" />
            </Link>
          </Reveal>
        </div>
      </section>

      <section className="pb-16 sm:pb-20 lg:pb-28">
        <div className="container-luxe">
          <Reveal>
            <div className="overflow-hidden rounded-[28px] bg-sand">
              <div className="grid lg:grid-cols-[1.1fr_0.9fr]">
                <div className="p-7 sm:p-12 lg:p-16">
                  <p className="eyebrow mb-4">{t('home.newsletter.eyebrow')}</p>
                  <h2 className="max-w-lg text-3xl font-medium leading-[1.12] tracking-[-0.04em] text-ink sm:text-4xl">
                    {t('home.newsletter.title')}
                  </h2>
                  <p className="mt-4 max-w-md text-sm leading-7 text-muted">{t('home.newsletter.body')}</p>
                  <NewsletterForm className="mt-7 max-w-md" />
                  <p className="mt-3 text-[10px] text-muted/70">{t('home.newsletter.privacy')}</p>
                </div>
                <div className="relative hidden min-h-[380px] lg:block">
                  <img
                    src="/images/editorial.jpg"
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-ink/10" />
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  )
}
