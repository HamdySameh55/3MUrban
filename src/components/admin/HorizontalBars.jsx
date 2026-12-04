import { useLanguage } from '../../contexts/LanguageContext'
import { localize } from '../../utils'

export default function HorizontalBars({ data, color = '#A58B6A' }) {
  const { language } = useLanguage()
  const max = Math.max(...data.map((item) => item.value), 1)

  return (
    <div className="space-y-4">
      {data.map((item) => (
        <div key={item.id || item.nameEn}>
          <div className="mb-1.5 flex items-center justify-between gap-3 text-[11px]">
            <span className="text-muted">{localize(language, item.nameEn, item.nameAr)}</span>
            <span className="font-medium text-ink">{item.value}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-sand">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{ width: `${(item.value / max) * 100}%`, backgroundColor: color }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}
