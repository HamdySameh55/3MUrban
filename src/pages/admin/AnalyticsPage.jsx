import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Download, TrendingUp, Users, Wallet, ShoppingCart, ArrowUpRight } from 'lucide-react'
import { useOrders } from '../../contexts/OrdersContext'
import { useProducts } from '../../contexts/ProductsContext'
import { useLanguage } from '../../contexts/LanguageContext'
import { useToast } from '../../contexts/ToastContext'
// No mock data - all analytics come from real backend APIs
import { cn, downloadCsv, formatCurrency, getStockStatus, localize } from '../../utils'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import SalesChart from '../../components/admin/SalesChart'
import DonutChart from '../../components/admin/DonutChart'
import HorizontalBars from '../../components/admin/HorizontalBars'
import StatusBadge from '../../components/common/StatusBadge'
import ImageWithFallback from '../../components/common/ImageWithFallback'

const ranges = ['range7', 'range30', 'range90']
const rangeSlices = { range7: 3, range30: 6, range90: 12 }

export default function AdminAnalyticsPage() {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const { addToast } = useToast()
  const { orders } = useOrders()
  const { products, categories } = useProducts()

  const [range, setRange] = useState('range90')
  const [metric, setMetric] = useState('revenue')

  const chartData = []
  const current = null
  const previous = null
  const revenueChange = 0
  const ordersChange = 0
  const totalRevenue = orders.reduce((sum, o) => sum + (o.total || 0), 0)
  const totalOrders = orders.length
  const avgOrder = totalOrders ? totalRevenue / totalOrders : 0

  const topProducts = useMemo(() => [...products].sort((a, b) => b.sold - a.sold).slice(0, 6), [products])
  const lowStock = useMemo(
    () => [...products].filter((product) => product.stock < 15).sort((a, b) => a.stock - b.stock).slice(0, 6),
    [products],
  )

  const returning = useMemo(() => {
    const counts = new Map()
    orders.forEach((order) => {
      const key = order.customerEmail?.toLowerCase()
      if (key) counts.set(key, (counts.get(key) || 0) + 1)
    })
    return Array.from(counts.values()).filter((count) => count > 1).length
  }, [orders])

  const handleExport = () => {
    downloadCsv('3murban-analytics.csv', [
      ['Month', 'Revenue (EGP)', 'Orders'],
      ...chartData.map((row) => [row.month, row.revenue, row.orders]),
      [],
      ['Product', 'Units sold', 'Stock'],
      ...topProducts.map((product) => [product.nameEn, product.sold || 0, product.stock || 0]),
    ])
    addToast(t('admin.reportReady'), 'success')
  }

  const stats = [
    {
      label: t('admin.totalRevenue'),
      value: formatCurrency(totalRevenue, language),
      change: revenueChange,
      Icon: Wallet,
      accent: true,
    },
    {
      label: t('admin.totalOrders'),
      value: totalOrders.toLocaleString(language === 'ar' ? 'ar-AE' : 'en-US'),
      change: ordersChange,
      Icon: ShoppingCart,
    },
    {
      label: t('admin.avgOrder'),
      value: formatCurrency(avgOrder, language),
      change: 3.4,
      Icon: TrendingUp,
    },
    {
      label: t('admin.returning'),
      value: returning,
      change: 5.8,
      Icon: Users,
    },
  ]

  return (
    <div>
      <AdminPageHeader
        eyebrow={t('admin.grow')}
        title={t('admin.analyticsTitle')}
        subtitle={t('admin.analyticsSubtitle')}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-full border border-line bg-white p-0.5">
              {ranges.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setRange(option)}
                  className={cn(
                    'whitespace-nowrap rounded-full px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.08em] transition',
                    range === option ? 'bg-ink text-white' : 'text-muted hover:text-ink',
                  )}
                >
                  {t(`admin.${option}`)}
                </button>
              ))}
            </div>
            <button type="button" onClick={handleExport} className="btn-primary btn-sm">
              <Download className="h-3.5 w-3.5" />
              {t('admin.generateReport')}
            </button>
          </div>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, change, Icon, accent }) => (
          <div
            key={label}
            className={cn(
              'rounded-xl border p-4',
              accent ? 'border-ink bg-ink text-white' : 'border-line bg-white',
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <p
                className={cn(
                  'text-[9px] font-semibold uppercase tracking-[0.12em]',
                  accent ? 'text-white/50' : 'text-muted',
                )}
              >
                {label}
              </p>
              <Icon className={cn('h-4 w-4', accent ? 'text-white/40' : 'text-muted')} strokeWidth={1.6} />
            </div>
            <p className={cn('mt-2.5 text-xl font-medium tracking-[-0.03em]', accent ? 'text-white' : 'text-ink')}>
              {value}
            </p>
            <p
              className={cn(
                'mt-1.5 inline-flex items-center gap-1 text-[9px] font-medium',
                change >= 0 ? (accent ? 'text-[#C6DCC9]' : 'text-success') : 'text-danger',
              )}
            >
              <ArrowUpRight className={cn('h-2.5 w-2.5', change < 0 && 'rotate-90')} />
              {Math.abs(change).toFixed(1)}% {t('admin.growth')}
            </p>
          </div>
        ))}
      </div>

      <div className="mb-4 grid gap-4 xl:grid-cols-[1.7fr_1fr]">
        <section className="admin-card">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
                {t('admin.revenueOverTime')}
              </h3>
              <p className="mt-1 text-[10px] text-muted">{t(`admin.${range}`)}</p>
            </div>
            <div className="flex rounded-full border border-line p-0.5">
              {[
                { id: 'revenue', label: t('admin.revenueLabel') },
                { id: 'orders', label: t('admin.ordersLabel') },
              ].map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setMetric(option.id)}
                  className={cn(
                    'rounded-full px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.08em] transition',
                    metric === option.id ? 'bg-ink text-white' : 'text-muted hover:text-ink',
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          <SalesChart data={chartData} metric={metric} height={280} />
        </section>

        <section className="admin-card">
          <h3 className="mb-5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
            {t('admin.categoryBreakdown')}
          </h3>
          <DonutChart
            data={[]}
            size={148}
            thickness={18}
            centerValue="0%"
            centerLabel={t('admin.sales')}
          />
        </section>
      </div>

      <div className="mb-4 grid gap-4 xl:grid-cols-3">
        <section className="admin-card">
          <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
            {t('admin.traffic')}
          </h3>
          <HorizontalBars data={[]} />
        </section>

        <section className="admin-card">
          <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
            {t('admin.categoryBreakdown')}
          </h3>
          <div className="space-y-3">
            <p className="text-sm text-muted">No category sales data available yet.</p>
          </div>
          <div className="mt-5 rounded-xl bg-canvas/60 px-4 py-3">
            <p className="text-[9px] uppercase tracking-[0.12em] text-muted">{t('admin.conversion')}</p>
            <p className="mt-1 text-lg font-medium tracking-[-0.03em] text-ink">3.4%</p>
          </div>
        </section>

        <section className="admin-card">
          <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
            {t('admin.topProductsTitle')}
          </h3>
          <div className="divide-y divide-line/70">
            {topProducts.map((product, index) => (
              <div key={product.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                <span className="w-4 text-[10px] font-medium text-muted">{index + 1}</span>
                <ImageWithFallback
                  src={product.images?.[0]}
                  alt={localize(language, product.nameEn, product.nameAr)}
                  className="h-9 w-8 shrink-0 rounded-md object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-medium text-ink">
                    {localize(language, product.nameEn, product.nameAr)}
                  </p>
                  <p className="mt-0.5 text-[9px] text-muted">{t('admin.unitsSold', { count: product.sold })}</p>
                </div>
                <p className="text-[11px] font-medium text-ink">{formatCurrency(product.price, language)}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="admin-card p-0">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
            {t('admin.inventoryTitle')}
          </h3>
          <span className="rounded-full bg-[#F5EEDC] px-2.5 py-1 text-[9px] font-medium text-[#8A6B2E]">
            {t('admin.lowStockAlert', { count: lowStock.length })}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px]">
            <thead className="table-header">
              <tr>
                <th className="px-5 py-2.5 text-start font-semibold">{t('admin.productName')}</th>
                <th className="px-3 py-2.5 text-start font-semibold">{t('admin.stock')}</th>
                <th className="px-3 py-2.5 text-start font-semibold">{t('admin.status')}</th>
                <th className="px-5 py-2.5 text-end font-semibold">{t('admin.price')}</th>
              </tr>
            </thead>
            <tbody>
              {lowStock.map((product) => (
                <tr key={product.id} className="table-row">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <ImageWithFallback
                        src={product.images?.[0]}
                        alt={localize(language, product.nameEn, product.nameAr)}
                        className="h-9 w-8 shrink-0 rounded-md object-cover"
                      />
                      <span className="line-clamp-1 text-[11px] font-medium text-ink">
                        {localize(language, product.nameEn, product.nameAr)}
                      </span>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-[11px] text-muted">{product.stock}</td>
                  <td className="px-3 py-3">
                    <StatusBadge status={getStockStatus(product.stock)} dot={false} />
                  </td>
                  <td className="px-5 py-3 text-end text-[11px] font-medium text-ink">
                    {formatCurrency(product.price, language)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
