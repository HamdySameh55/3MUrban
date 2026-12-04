import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../utils'
import ImageWithFallback from '../common/ImageWithFallback'

export default function ProductGallery({ product }) {
  const { t } = useTranslation()
  const [activeIndex, setActiveIndex] = useState(0)
  const images = product.images?.length ? product.images : ['/images/hero-alt.jpg']

  const go = (direction) => {
    setActiveIndex((current) => (current + direction + images.length) % images.length)
  }

  return (
    <div className="space-y-3">
      <div className="group relative aspect-[4/5] overflow-hidden rounded-2xl bg-sand">
        <ImageWithFallback
          key={images[activeIndex]}
          src={images[activeIndex]}
          alt={`${product.nameEn} — ${activeIndex + 1}`}
          className="h-full w-full object-cover animate-fade-in"
        />
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              className="absolute start-4 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-white/50 bg-white/80 text-ink opacity-0 shadow-sm backdrop-blur transition hover:bg-white group-hover:opacity-100 focus:opacity-100"
              aria-label={t('aria.previousImage')}
            >
              <ChevronLeft className="h-4 w-4 rtl-flip" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              className="absolute end-4 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-white/50 bg-white/80 text-ink opacity-0 shadow-sm backdrop-blur transition hover:bg-white group-hover:opacity-100 focus:opacity-100"
              aria-label={t('aria.nextImage')}
            >
              <ChevronRight className="h-4 w-4 rtl-flip" />
            </button>
            <span className="absolute bottom-4 end-4 rounded-full bg-ink/60 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur">
              {activeIndex + 1} / {images.length}
            </span>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div className="no-scrollbar flex gap-2.5 overflow-x-auto">
          {images.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => setActiveIndex(index)}
              className={cn(
                'relative aspect-[4/5] w-20 shrink-0 overflow-hidden rounded-xl border-2 transition sm:w-24',
                activeIndex === index
                  ? 'border-ink'
                  : 'border-transparent opacity-60 hover:opacity-100',
              )}
              aria-label={`View image ${index + 1}`}
            >
              <ImageWithFallback src={image} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
