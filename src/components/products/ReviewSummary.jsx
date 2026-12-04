import { useTranslation } from 'react-i18next'
import RatingStars from '../common/RatingStars'

export default function ReviewSummary({ product }) {
  const { t } = useTranslation()
  const distribution = [78, 15, 4, 2, 1]
  const reviews = [
    {
      name: 'Layla M.',
      date: 'Nov 12, 2026',
      rating: 5,
      title: 'Beautifully made',
      body: 'The fabric feels substantial and the fit is exactly as described. It has quickly become the piece I reach for most.',
    },
    {
      name: 'James K.',
      date: 'Nov 4, 2026',
      rating: 5,
      title: 'Worth the investment',
      body: 'Excellent attention to detail. The cut is modern without feeling trend-led, and the colour is even better in person.',
    },
    {
      name: 'Noor A.',
      date: 'Oct 26, 2026',
      rating: 4,
      title: 'A considered staple',
      body: 'Lovely quality and a very wearable shape. I sized up for a more relaxed fit and I am glad I did.',
    },
  ]

  return (
    <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
      <div>
        <div className="flex items-end gap-3">
          <span className="text-5xl font-medium tracking-[-0.05em] text-ink">{product.rating}</span>
          <div className="pb-1">
            <RatingStars rating={product.rating} size="md" />
            <p className="mt-1.5 text-[11px] text-muted">
              {t('product.basedOn', { count: product.reviewsCount })}
            </p>
          </div>
        </div>
        <div className="mt-5 space-y-2">
          {distribution.map((value, index) => (
            <div key={index} className="flex items-center gap-3 text-[11px] text-muted">
              <span className="w-3">{5 - index}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-sand">
                <div className="h-full rounded-full bg-accent" style={{ width: `${value}%` }} />
              </div>
              <span className="w-8 text-end">{value}%</span>
            </div>
          ))}
        </div>
      </div>
      <div className="space-y-5">
        {reviews.map((review) => (
          <article key={review.name} className="border-b border-line pb-5 last:border-0 last:pb-0">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-ink">{review.name}</p>
                <p className="mt-0.5 text-[10px] text-muted">{review.date}</p>
              </div>
              <RatingStars rating={review.rating} />
            </div>
            <p className="mt-3 text-[13px] font-medium text-ink">{review.title}</p>
            <p className="mt-1.5 text-[13px] leading-6 text-muted">{review.body}</p>
          </article>
        ))}
      </div>
    </div>
  )
}
