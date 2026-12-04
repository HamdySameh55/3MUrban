import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  ChevronLeft,
  ChevronRight,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { useProducts } from '../../contexts/ProductsContext'
import { useLanguage } from '../../contexts/LanguageContext'
import { useToast } from '../../contexts/ToastContext'
import { cn, formatCurrency, localize } from '../../utils'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import EmptyState from '../../components/common/EmptyState'
import StatusBadge from '../../components/common/StatusBadge'
import ImageWithFallback from '../../components/common/ImageWithFallback'
import ConfirmDialog from '../../components/common/ConfirmDialog'

const PAGE_SIZE = 8
const productStatus = (product) => product.status || (product.stock > 0 ? 'published' : 'draft')

export default function AdminProductsPage() {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const { products, categories, loading, deleteProduct } = useProducts()
  const { addToast } = useToast()

  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return products.filter((product) => {
      if (query) {
        const haystack = [product.nameEn, product.nameAr, product.id, product.slug]
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(query)) return false
      }
      if (category !== 'all' && product.category !== category) return false
      if (status !== 'all' && productStatus(product) !== status) return false
      return true
    })
  }, [products, search, category, status])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  useEffect(() => {
    setPage(1)
  }, [search, category, status])

  useEffect(() => {
    if (page > totalPages) setPage(totalPages)
  }, [page, totalPages])

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteProduct(deleteTarget.id)
      addToast(t('toast.productDeleted'), 'success')
      setDeleteTarget(null)
    } catch {
      addToast(t('common.somethingWentWrong'), 'error')
    } finally {
      setDeleting(false)
    }
  }

  const lowStock = products.filter((product) => product.stock > 0 && product.stock < 15).length
  const outOfStock = products.filter((product) => product.stock <= 0).length

  return (
    <div>
      <AdminPageHeader
        eyebrow={t('admin.manage')}
        title={t('admin.products')}
        subtitle={t('admin.productFormSubtitle')}
        action={
          <Link to="/admin/products/new" className="btn-primary btn-sm">
            <Plus className="h-3.5 w-3.5" />
            {t('admin.addProduct')}
          </Link>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        {[
          { label: t('admin.products'), value: products.length },
          { label: t('admin.lowStock'), value: lowStock },
          { label: t('admin.outOfStock'), value: outOfStock },
        ].map((stat) => (
          <div key={stat.label} className="admin-card flex items-center justify-between py-3.5">
            <span className="text-[9px] font-semibold uppercase tracking-[0.12em] text-muted">{stat.label}</span>
            <span className="text-lg font-medium tracking-[-0.03em] text-ink">{stat.value}</span>
          </div>
        ))}
      </div>

      <div className="admin-card p-0">
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('admin.searchProducts')}
              className="admin-input ps-9"
              aria-label={t('admin.searchProducts')}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute end-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted hover:text-ink"
                aria-label={t('common.clear')}
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="admin-input sm:w-40"
              aria-label={t('admin.category')}
            >
              <option value="all">{t('admin.allCategories')}</option>
              {categories.map((item) => (
                <option key={item.id} value={item.id}>
                  {localize(language, item.nameEn, item.nameAr)}
                </option>
              ))}
            </select>
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="admin-input sm:w-36"
              aria-label={t('admin.status')}
            >
              <option value="all">{t('admin.allStatuses')}</option>
              <option value="published">{t('admin.published')}</option>
              <option value="draft">{t('admin.draft')}</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="skeleton h-12 w-full rounded-lg" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Package}
            title={t('admin.noProducts')}
            body={t('admin.noProductsBody')}
            actionLabel={t('admin.addProduct')}
            actionTo="/admin/products/new"
            className="py-16"
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[760px]">
                <thead className="table-header">
                  <tr>
                    <th className="px-4 py-2.5 text-start font-semibold">{t('admin.productName')}</th>
                    <th className="px-3 py-2.5 text-start font-semibold">{t('admin.category')}</th>
                    <th className="px-3 py-2.5 text-start font-semibold">{t('admin.price')}</th>
                    <th className="px-3 py-2.5 text-start font-semibold">{t('admin.stock')}</th>
                    <th className="px-3 py-2.5 text-start font-semibold">{t('admin.status')}</th>
                    <th className="px-4 py-2.5 text-end font-semibold">{t('admin.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((product) => {
                    const productCategory = categories.find((item) => item.id === product.category)
                    return (
                      <tr key={product.id} className="table-row">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <ImageWithFallback
                              src={product.images?.[0]}
                              alt={localize(language, product.nameEn, product.nameAr)}
                              className="h-11 w-10 shrink-0 rounded-lg object-cover"
                            />
                            <div className="min-w-0">
                              <Link
                                to={`/admin/products/${product.id}/edit`}
                                className="line-clamp-1 text-[12px] font-medium text-ink hover:text-accent-dark"
                              >
                                {localize(language, product.nameEn, product.nameAr)}
                              </Link>
                              <p className="mt-0.5 text-[9px] uppercase tracking-[0.08em] text-muted">{product.id}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-[11px] text-muted">
                          {productCategory
                            ? localize(language, productCategory.nameEn, productCategory.nameAr)
                            : product.category}
                        </td>
                        <td className="px-3 py-3 text-[11px] font-medium text-ink">
                          {formatCurrency(product.price, language)}
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={cn(
                              'text-[11px] font-medium',
                              product.stock === 0 ? 'text-danger' : product.stock < 15 ? 'text-[#8A6B2E]' : 'text-ink',
                            )}
                          >
                            {product.stock}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <StatusBadge status={productStatus(product)} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <Link
                              to={`/admin/products/${product.id}/edit`}
                              className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-sand hover:text-ink"
                              aria-label={t('admin.editProduct')}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(product)}
                              className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-[#F7E9E7] hover:text-danger"
                              aria-label={t('admin.deleteProduct')}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-line/70 md:hidden">
              {visible.map((product) => (
                <div key={product.id} className="flex gap-3 p-4">
                  <ImageWithFallback
                    src={product.images?.[0]}
                    alt={localize(language, product.nameEn, product.nameAr)}
                    className="h-20 w-16 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/admin/products/${product.id}/edit`}
                        className="line-clamp-2 text-[12px] font-medium text-ink"
                      >
                        {localize(language, product.nameEn, product.nameAr)}
                      </Link>
                      <StatusBadge status={productStatus(product)} />
                    </div>
                    <p className="mt-1 text-[10px] text-muted">
                      {formatCurrency(product.price, language)} · {t('admin.stock')}: {product.stock}
                    </p>
                    <div className="mt-2 flex gap-3">
                      <Link
                        to={`/admin/products/${product.id}/edit`}
                        className="text-[10px] font-medium uppercase tracking-[0.08em] text-muted hover:text-ink"
                      >
                        {t('admin.edit')}
                      </Link>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(product)}
                        className="text-[10px] font-medium uppercase tracking-[0.08em] text-muted hover:text-danger"
                      >
                        {t('admin.delete')}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3">
              <p className="text-[10px] text-muted">
                {t('shop.showing', { count: visible.length, total: filtered.length })}
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={page === 1}
                  className="grid h-8 w-8 place-items-center rounded-lg border border-line text-muted transition hover:border-ink hover:text-ink disabled:opacity-40"
                  aria-label={t('aria.previousImage')}
                >
                  <ChevronLeft className="h-3.5 w-3.5 rtl-flip" />
                </button>
                <span className="px-2 text-[10px] text-muted">
                  {page} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                  disabled={page === totalPages}
                  className="grid h-8 w-8 place-items-center rounded-lg border border-line text-muted transition hover:border-ink hover:text-ink disabled:opacity-40"
                  aria-label={t('aria.nextImage')}
                >
                  <ChevronRight className="h-3.5 w-3.5 rtl-flip" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={t('admin.deleteProductTitle')}
        body={
          deleteTarget
            ? t('admin.deleteProductBody', {
                name: localize(language, deleteTarget.nameEn, deleteTarget.nameAr),
              })
            : ''
        }
        confirmLabel={t('admin.deleteProduct')}
        loading={deleting}
      />
    </div>
  )
}
