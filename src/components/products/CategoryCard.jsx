import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { useLanguage } from '../../contexts/LanguageContext'
import { useProducts } from '../../contexts/ProductsContext'
import { cn, localize } from '../../utils'
import { useTranslation } from 'react-i18next'

export default function CategoryCard({ category, className, tall = false }) {
  const { language } = useLanguage()
  const { getProductCount } = useProducts()
  const { t } = useTranslation()
  const count = getProductCount(category.id)

  return (
    <Link
      to={`/categories/${category.slug}`}
      className={cn(
        'group relative block overflow-hidden rounded-2xl bg-sand',
        tall ? 'aspect-[3/4]' : 'aspect-[3/4]',
        className,
      )}
    >
      <img
        src={category.image}
        alt={localize(language, category.nameEn, category.nameAr)}
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1100ms] ease-out group-hover:scale-[1.045]"
        loading="lazy"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-ink/65 via-ink/5 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-6 sm:p-7">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="mb-1 text-[9px] font-medium uppercase tracking-[0.2em] text-white/60">
              {t('common.items', { count })}
            </p>
            <h3 className="text-2xl font-medium tracking-[-0.03em] text-white">
              {localize(language, category.nameEn, category.nameAr)}
            </h3>
            <p className="mt-1 text-[11px] text-white/60">
              {localize(language, category.taglineEn, category.taglineAr)}
            </p>
          </div>
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/30 bg-white/10 text-white backdrop-blur transition-all duration-300 group-hover:bg-white group-hover:text-ink">
            <ArrowUpRight className="h-4 w-4 rtl-flip" />
          </span>
        </div>
      </div>
    </Link>
  )
}
