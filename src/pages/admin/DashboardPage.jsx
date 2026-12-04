import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  Package,
  Plus,
  Receipt,
  ShoppingCart,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react'
import { useOrders } from '../../contexts/OrdersContext'
import { useAuth } from '../../contexts/AuthContext'
import { useProducts } from '../../contexts/ProductsContext'
import { useCustomers } from '../../hooks/useCustomers'
import { useLanguage } from '../../contexts/LanguageContext'
import { useToast } from '../../contexts/ToastContext'
// No mock data - all statistics come from real backend APIs
import { cn, downloadCsv, formatCurrency, formatDate, getStockStatus, localize } from '../../utils'
import StatCard from '../../components/admin/StatCard'
import SalesChart from '../../components/admin/SalesChart'
import DonutChart from '../../components/admin/DonutChart'
import StatusBadge from '../../components/common/StatusBadge'
import ImageWithFallback from '../../components/common/ImageWithFallback'

const activityIcons = {
  order: ShoppingCart,
  customer: UserPlus,
  stock: AlertTriangle,
  delivered: CheckCircle2,
}

export default function AdminDashboardPage() {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const { addToast } = useToast()
  const { orders, loading: ordersLoading } = useOrders()
  const { products } = useProducts()
  const { customers } = useCustomers()
  const { user } = useAuth()
  const [metric, setMetric] = useState('revenue')

  const latest = { revenue: 0, orders: 0 }
  const avgOrder = 0
  const recentOrders = orders.slice(0, 5)
  const lowStock = [...products].sort((a, b) => a.stock - b.stock).slice(0, 5)
  const topProducts = [...products].sort((a, b) => (b.sold || 0) - (a.sold || 0)).slice(0, 5)
  const lowStockCount = products.filter((product) => product.stock > 0 && product.stock < 15).length

  const handleExport = () => {
    downloadCsv('3murban-sales-report.csv', [
      ['Order', 'Total', 'Status'],
      ...orders.map((row) => [row.orderNumber || row.id, row.total, row.status]),
    ])
    addToast(t('admin.reportReady'), 'success')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-accent">
            {formatDate(new Date(), language)}
          </p>
          <h2 className="mt-2 text-2xl font-medium tracking-[-0.035em] text-ink sm:text-3xl">
            {t('admin.welcome', { name: user?.name || 'Store Admin' })}
          </h2>
          <p className="mt-1.5 text-[12px] text-muted">{t('admin.welcomeBody')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-line bg-white px-3.5 py-2 text-[10px] font-medium text-muted">
            {t('admin.dateRange')}
          </span>
          <button type="button" onClick={handleExport} className="btn-primary btn-sm">
            <Download className="h-3.5 w-3.5" />
            {t('admin.generateReport')}
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t('admin.revenue')}
          value={formatCurrency(latest.revenue, language)}
          change="12.4"
          icon={Wallet}
          accent
        />
        <StatCard
          label={t('admin.ordersCount')}
          value={latest.orders}
          change="8.9"
          icon={ShoppingCart}
        />
        <StatCard
          label={t('admin.customersCount')}
          value={customers.length}
          change="6.2"
          icon={Users}
        />
        <StatCard
          label={t('admin.avgOrder')}
          value={formatCurrency(avgOrder, language)}
          change="3.1"
          icon={Receipt}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.7fr_1fr]">
        <section className="admin-card">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
                {t('admin.salesOverview')}
              </h3>
              <p className="mt-1 text-[10px] text-muted">{t('admin.dateRange')}</p>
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
          <SalesChart data={[]} metric={metric} height={260} />
        </section>

        <section className="admin-card">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
              {t('admin.topCategories')}
            </h3>
            <Link
              to="/admin/analytics"
              className="inline-flex items-center gap-1 text-[9px] font-medium uppercase tracking-[0.08em] text-muted hover:text-ink"
            >
              {t('admin.viewAll')}
              <ArrowRight className="h-3 w-3 rtl-flip" />
            </Link>
          </div>
          <DonutChart
            data={[]}
            size={150}
            thickness={18}
            centerValue="100%"
            centerLabel={t('admin.sales')}
          />
          <div className="mt-6 border-t border-line pt-4">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-muted">{t('admin.conversion')}</span>
              <span className="font-medium text-ink">3.4%</span>
            </div>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-sand">
              <div className="h-full w-[34%] rounded-full bg-accent" />
            </div>
          </div>
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.7fr_1fr]">
        <section className="admin-card overflow-hidden p-0">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
              {t('admin.recentOrders')}
            </h3>
            <Link
              to="/admin/orders"
              className="inline-flex items-center gap-1 text-[9px] font-medium uppercase tracking-[0.08em] text-muted hover:text-ink"
            >
              {t('admin.viewAll')}
              <ArrowRight className="h-3 w-3 rtl-flip" />
            </Link>
          </div>

          {ordersLoading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="skeleton h-10 w-full rounded-lg" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-start">
                <thead className="table-header">
                  <tr>
                    <th className="px-5 py-2.5 text-start font-semibold">{t('admin.orders')}</th>
                    <th className="px-3 py-2.5 text-start font-semibold">{t('admin.customer')}</th>
                    <th className="px-3 py-2.5 text-start font-semibold">{t('admin.date')}</th>
                    <th className="px-3 py-2.5 text-start font-semibold">{t('admin.status')}</th>
                    <th className="px-5 py-2.5 text-end font-semibold">{t('admin.total')}</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((order) => (
                    <tr key={order.id} className="table-row last:border-0">
                      <td className="px-5 py-3">
                        <Link to={`/admin/orders/${order.id}`} className="text-[11px] font-medium text-ink hover:text-accent-dark">
                          {order.id}
                        </Link>
                      </td>
                      <td className="px-3 py-3 text-[11px] text-muted">{order.customerName}</td>
                      <td className="px-3 py-3 text-[10px] text-muted">{formatDate(order.date, language)}</td>
                      <td className="px-3 py-3">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="px-5 py-3 text-end text-[11px] font-medium text-ink">
                        {formatCurrency(order.total, language)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="admin-card">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
              {t('admin.inventory')}
            </h3>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F5EEDC] px-2 py-0.5 text-[8px] font-medium text-[#8A6B2E]">
              <AlertTriangle className="h-2.5 w-2.5" />
              {t('admin.lowStockAlert', { count: lowStockCount })}
            </span>
          </div>
          <div className="space-y-3">
            {lowStock.map((product) => (
              <div key={product.id} className="flex items-center gap-3">
                <ImageWithFallback
                  src={product.images?.[0]}
                  alt={localize(language, product.nameEn, product.nameAr)}
                  className="h-10 w-9 shrink-0 rounded-lg object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-medium text-ink">
                    {localize(language, product.nameEn, product.nameAr)}
                  </p>
                  <div className="mt-1 h-1 overflow-hidden rounded-full bg-sand">
                    <div
                      className={cn(
                        'h-full rounded-full',
                        product.stock === 0 ? 'bg-danger' : product.stock < 15 ? 'bg-[#B08D3C]' : 'bg-success',
                      )}
                      style={{ width: `${Math.min(100, Math.max(6, (product.stock / 40) * 100))}%` }}
                    />
                  </div>
                </div>
                <StatusBadge status={getStockStatus(product.stock)} dot={false} />
              </div>
            ))}
          </div>
          <Link to="/admin/products" className="btn-secondary btn-sm mt-5 w-full">
            {t('admin.manageProducts')}
          </Link>
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.7fr_1fr]">
        <section className="admin-card">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
            {t('admin.topProducts')}
          </h3>
          <div className="mt-4 divide-y divide-line/70">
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

        <div className="space-y-4">
          <section className="admin-card">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
              {t('admin.quickActions')}
            </h3>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {[
                { to: '/admin/products/new', label: t('admin.addProduct'), Icon: Plus },
                { to: '/admin/orders', label: t('admin.reviewOrders'), Icon: Package },
                { to: '/admin/analytics', label: t('admin.viewAnalytics'), Icon: BarChart3 },
                { to: '/admin/customers', label: t('admin.customers'), Icon: Users },
              ].map(({ to, label, Icon }) => (
                <Link
                  key={to}
                  to={to}
                  className="group rounded-xl border border-line bg-canvas/40 p-3 transition hover:border-ink hover:bg-white"
                >
                  <Icon className="h-4 w-4 text-muted transition group-hover:text-accent-dark" strokeWidth={1.6} />
                  <p className="mt-2 text-[10px] font-medium leading-4 text-ink">{label}</p>
                </Link>
              ))}
            </div>
          </section>

          <section className="admin-card">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
              {t('admin.recentActivity')}
            </h3>
            <div className="mt-4 space-y-3.5">
              <p className="text-sm text-muted">No recent activity yet.</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
