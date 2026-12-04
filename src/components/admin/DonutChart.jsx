import { useLanguage } from '../../contexts/LanguageContext'
import { localize } from '../../utils'

export default function DonutChart({ data, size = 160, thickness = 18, centerLabel, centerValue }) {
  const { language } = useLanguage()
  const total = data.reduce((sum, item) => sum + item.value, 0) || 1
  let offset = 0

  const segments = data.map((item) => {
    const percentage = (item.value / total) * 100
    const segment = { ...item, percentage, offset }
    offset += percentage
    return segment
  })

  const gradient = segments
    .map((segment) => `${segment.color} ${segment.offset}% ${segment.offset + segment.percentage}%`)
    .join(', ')

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
      <div
        className="relative shrink-0 rounded-full"
        style={{
          width: size,
          height: size,
          background: `conic-gradient(${gradient})`,
        }}
      >
        <div
          className="absolute inset-0 m-auto flex flex-col items-center justify-center rounded-full bg-white text-center"
          style={{ width: size - thickness * 2, height: size - thickness * 2 }}
        >
          <span className="text-2xl font-medium tracking-[-0.03em] text-ink">{centerValue || total}</span>
          <span className="mt-0.5 text-[8px] uppercase tracking-[0.14em] text-muted">{centerLabel}</span>
        </div>
      </div>
      <div className="w-full space-y-3">
        {segments.map((segment) => (
          <div key={segment.id || segment.nameEn} className="flex items-center gap-2.5">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: segment.color }} />
            <span className="flex-1 text-[11px] text-muted">
              {localize(language, segment.nameEn, segment.nameAr)}
            </span>
            <span className="text-[11px] font-medium text-ink">{segment.value}%</span>
          </div>
        ))}
      </div>
    </div>
  )
}
