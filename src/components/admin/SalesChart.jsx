import { useId, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLanguage } from '../../contexts/LanguageContext'
import { formatCurrency } from '../../utils'

export default function SalesChart({ data, metric = 'revenue', height = 240 }) {
  const { language } = useLanguage()
  const { t } = useTranslation()
  const gradientId = useId().replace(/:/g, '')
  const [activeIndex, setActiveIndex] = useState(data.length - 1)

  const chart = useMemo(() => {
    const width = 720
    const paddingX = 44
    const paddingTop = 24
    const paddingBottom = 36
    const innerWidth = width - paddingX * 2
    const innerHeight = height - paddingTop - paddingBottom

    if (!Array.isArray(data) || data.length === 0) {
      return { width, height, paddingX, paddingTop, paddingBottom, points: [], linePath: '', areaPath: '', gridLines: [], maxValue: 0 }
    }

    const values = data.map((item) => (metric === 'orders' ? (item?.orders ?? 0) : (item?.revenue ?? 0)))
    const maxValue = Math.max(...values, 1) * 1.12
    const step = innerWidth / Math.max(1, data.length - 1)
    const points = data.map((item, index) => ({
      x: paddingX + step * index,
      y: paddingTop + innerHeight - ((values[index] ?? 0) / maxValue) * innerHeight,
      value: values[index] ?? 0,
      label: language === 'ar' ? (item?.monthAr ?? '') : (item?.month ?? ''),
    }))
    const linePath = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ')
    const areaPath = points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${paddingTop + innerHeight} L ${points[0].x} ${paddingTop + innerHeight} Z`
      : ''
    const gridLines = Array.from({ length: 5 }).map((_, index) => {
      const y = paddingTop + (innerHeight / 4) * index
      const value = Math.round(maxValue - (maxValue / 4) * index)
      return { y, value }
    })
    return { width, height, paddingX, paddingTop, paddingBottom, points, linePath, areaPath, gridLines, maxValue }
  }, [data, metric, height, language])

  if (!data || data.length === 0) {
    return (
      <div className="flex h-[240px] items-center justify-center text-sm text-muted">
        No sales data available yet.
      </div>
    )
  }
  const active = chart.points[activeIndex] || chart.points[chart.points.length - 1]
  const activeItem = data[activeIndex] || data[data.length - 1]

  const formatValue = (value) => {
    if (metric === 'orders') return value.toLocaleString(language === 'ar' ? 'ar-AE' : 'en-US')
    return formatCurrency(value, language)
  }

  return (
    <div>
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <p className="text-[9px] uppercase tracking-[0.14em] text-muted">
            {metric === 'orders' ? t('admin.ordersOverTime') : t('admin.revenueLabel')}
          </p>
          <p className="mt-1 text-2xl font-medium tracking-[-0.03em] text-ink">
            {formatValue(active?.value || 0)}
          </p>
        </div>
        <p className="text-[10px] text-muted">
          {activeItem ? (language === 'ar' ? activeItem.monthAr : activeItem.month) : ''}
        </p>
      </div>

      <svg
        viewBox={`0 0 ${chart.width} ${chart.height}`}
        className="w-full"
        role="img"
        aria-label={t('admin.salesOverview')}
        preserveAspectRatio="none"
        style={{ height }}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#A58B6A" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#A58B6A" stopOpacity="0" />
          </linearGradient>
        </defs>
        {chart.gridLines.map((line) => (
          <g key={line.y}>
            <line
              x1={chart.paddingX}
              x2={chart.width - chart.paddingX}
              y1={line.y}
              y2={line.y}
              stroke="#E5E0D8"
              strokeDasharray="3 5"
            />
            <text x={chart.paddingX - 8} y={line.y + 3} textAnchor="end" fontSize="8" fill="#9A958D">
              {metric === 'orders'
                ? line.value
                : `${Math.round(line.value / 1000)}k`}
            </text>
          </g>
        ))}
        <path d={chart.areaPath} fill={`url(#${gradientId})`} />
        <path
          d={chart.linePath}
          fill="none"
          stroke="#A58B6A"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {chart.points.map((point, index) => (
          <g key={point.label}>
            <circle
              cx={point.x}
              cy={point.y}
              r={index === activeIndex ? 4 : 2.5}
              fill={index === activeIndex ? '#1C1C1C' : '#A58B6A'}
              stroke="#fff"
              strokeWidth="1.5"
              className="cursor-pointer"
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => setActiveIndex(index)}
            >
              <title>{`${point.label}: ${formatValue(point.value)}`}</title>
            </circle>
            <text
              x={point.x}
              y={height - 12}
              textAnchor="middle"
              fontSize="8"
              fill={index === activeIndex ? '#1C1C1C' : '#9A958D'}
              className="cursor-pointer"
              onClick={() => setActiveIndex(index)}
            >
              {point.label}
            </text>
            {index === activeIndex && (
              <line
                x1={point.x}
                x2={point.x}
                y1={point.y + 4}
                y2={chart.paddingTop + height - chart.paddingTop - chart.paddingBottom}
                stroke="#A58B6A"
                strokeWidth="1"
                strokeDasharray="2 4"
                opacity="0.5"
              />
            )}
          </g>
        ))}
      </svg>
    </div>
  )
}
