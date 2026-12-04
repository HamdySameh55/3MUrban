import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pencil, Plus, Search, Tags, Trash2, X } from 'lucide-react'
import { useProducts } from '../../contexts/ProductsContext'
import { useLanguage } from '../../contexts/LanguageContext'
import { useToast } from '../../contexts/ToastContext'
import { localize, slugify } from '../../utils'
import { productService } from '../../services/productService'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import EmptyState from '../../components/common/EmptyState'
import Modal from '../../components/common/Modal'
import ConfirmDialog from '../../components/common/ConfirmDialog'
import FormField from '../../components/forms/FormField'
import Input, { Textarea } from '../../components/forms/Input'
import ImageWithFallback from '../../components/common/ImageWithFallback'

const emptyForm = {
  nameEn: '',
  nameAr: '',
  descriptionEn: '',
  descriptionAr: '',
  image: '/images/editorial.jpg',
}

export default function AdminCategoriesPage() {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const { products, categories, createCategory, updateCategory, deleteCategory } = useProducts()
  const { addToast } = useToast()

  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState('')
  const [imageError, setImageError] = useState('')

  const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
  const MAX_IMAGE_BYTES = 5 * 1024 * 1024

  const clearImageSelection = () => {
    setImageFile(null)
    setImagePreview('')
    setImageError('')
  }

  const handleImageSelect = (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    setImageError('')
    if (!file) return
    const ext = (file.name.split('.').pop() || '').toLowerCase()
    if (!['jpg', 'jpeg', 'png', 'webp'].includes(ext) || !ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setImageError(t('admin.invalidFileType'))
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setImageError(t('admin.invalidFileType'))
      return
    }
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return [...categories]
      .sort((a, b) => (a.order || 0) - (b.order || 0))
      .filter((category) =>
        query
          ? [category.nameEn, category.nameAr, category.slug].join(' ').toLowerCase().includes(query)
          : true,
      )
  }, [categories, search])

  const countFor = (categoryId) => products.filter((product) => product.category === categoryId).length

  const openAdd = () => {
    setEditing(null)
    setForm(emptyForm)
    setErrors({})
    clearImageSelection()
    setModalOpen(true)
  }

  const openEdit = (category) => {
    setEditing(category)
    setForm({
      nameEn: category.nameEn || '',
      nameAr: category.nameAr || '',
      descriptionEn: category.descriptionEn || '',
      descriptionAr: category.descriptionAr || '',
      image: category.image || '',
    })
    setErrors({})
    clearImageSelection()
    setModalOpen(true)
  }

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  const handleSave = async (event) => {
    event.preventDefault()
    const next = {}
    if (!form.nameEn.trim()) next.nameEn = t('checkout.validationRequired')
    if (!form.nameAr.trim()) next.nameAr = t('checkout.validationRequired')
    setErrors(next)
    if (Object.keys(next).length > 0) return

    let slug = slugify(form.nameEn)
    if (!slug) slug = `category-${Date.now()}`
    const duplicate = categories.some(
      (category) => category.slug === slug && category.id !== editing?.id,
    )
    if (duplicate) slug = `${slug}-${Date.now().toString().slice(-4)}`

    const payload = {
      nameEn: form.nameEn.trim(),
      nameAr: form.nameAr.trim(),
      descriptionEn: form.descriptionEn.trim(),
      descriptionAr: form.descriptionAr.trim() || form.descriptionEn.trim(),
      image: form.image || '',
      taglineEn: editing?.taglineEn || form.nameEn.trim(),
      taglineAr: editing?.taglineAr || form.nameAr.trim(),
      slug,
    }

    setSaving(true)
    try {
      let targetId = editing?.id
      if (editing) {
        await updateCategory(editing.id, payload)
        addToast(t('admin.categorySaved'), 'success')
      } else {
        const created = await createCategory(payload)
        targetId = created?.id
        addToast(t('admin.categoryCreated'), 'success')
      }

      // Upload the selected image from the computer, then persist it on the category.
      if (imageFile && targetId) {
        try {
          const updated = await productService.uploadCategoryImage(targetId, imageFile)
          // Reconcile with the uploaded image URL and keep other fields.
          await updateCategory(targetId, { ...payload, image: updated.image })
        } catch {
          addToast(t('admin.categoryImageUploadError'), 'error')
          return
        }
      }

      clearImageSelection()
      setModalOpen(false)
    } catch {
      addToast(t('common.somethingWentWrong'), 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteCategory(deleteTarget.id)
      addToast(t('admin.categoryDeleted'), 'success')
      setDeleteTarget(null)
    } catch (error) {
      if (error?.code === 'CATEGORY_IN_USE' || error?.code === 'CATEGORY_HAS_PRODUCTS') {
        addToast(t('admin.categoryHasProducts'), 'error')
      } else {
        addToast(t('common.somethingWentWrong'), 'error')
      }
      setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow={t('admin.manage')}
        title={t('admin.categories')}
        subtitle={t('home.categories.subtitle')}
        action={
          <button type="button" onClick={openAdd} className="btn-primary btn-sm">
            <Plus className="h-3.5 w-3.5" />
            {t('admin.addCategory')}
          </button>
        }
      />

      <div className="admin-card mb-4 flex items-center gap-3 py-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('admin.searchCategories')}
            className="admin-input ps-9"
            aria-label={t('admin.searchCategories')}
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
        <span className="shrink-0 text-[10px] text-muted">
          {t('admin.productsCount', { count: products.length })}
        </span>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Tags}
          title={t('common.noResults')}
          body={t('admin.noProductsBody')}
          actionLabel={t('admin.addCategory')}
          onAction={openAdd}
          className="admin-card py-16"
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((category) => (
            <article key={category.id} className="admin-card overflow-hidden p-0">
              <div className="relative aspect-[16/9] bg-sand">
                <ImageWithFallback
                  src={category.image}
                  alt={localize(language, category.nameEn, category.nameAr)}
                  className="h-full w-full object-cover"
                />
                <span className="absolute start-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[9px] font-medium text-ink backdrop-blur">
                  {t('admin.productsCount', { count: countFor(category.id) })}
                </span>
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-[13px] font-medium text-ink">
                      {localize(language, category.nameEn, category.nameAr)}
                    </h3>
                    <p className="mt-0.5 truncate text-[10px] text-muted">
                      {language === 'ar' ? category.nameEn : category.nameAr} · /{category.slug}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(category)}
                      className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-sand hover:text-ink"
                      aria-label={t('admin.editCategory')}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(category)}
                      className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-[#F7E9E7] hover:text-danger"
                      aria-label={t('admin.deleteCategoryTitle')}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <p className="mt-2 line-clamp-2 text-[10px] leading-5 text-muted">
                  {localize(language, category.descriptionEn, category.descriptionAr)}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? t('admin.editCategory') : t('admin.addCategory')}
        size="lg"
        footer={
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" className="btn-secondary btn-sm" onClick={() => setModalOpen(false)}>
              {t('common.cancel')}
            </button>
            <button type="submit" form="category-form" disabled={saving} className="btn-primary btn-sm">
              {saving ? (
                <>
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" />
                  {t('common.loading')}
                </>
              ) : (
                t('common.save')
              )}
            </button>
          </div>
        }
      >
        <form id="category-form" onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2" noValidate>
          <FormField label={t('admin.categoryName')} htmlFor="category-name-en" error={errors.nameEn}>
            <Input
              id="category-name-en"
              value={form.nameEn}
              onChange={(event) => update('nameEn', event.target.value)}
              error={errors.nameEn}
            />
          </FormField>
          <FormField label={t('admin.categoryNameAr')} htmlFor="category-name-ar" error={errors.nameAr}>
            <Input
              id="category-name-ar"
              value={form.nameAr}
              onChange={(event) => update('nameAr', event.target.value)}
              error={errors.nameAr}
              dir="rtl"
            />
          </FormField>
          <FormField label={t('admin.categoryDescription')} htmlFor="category-description-en" className="sm:col-span-2">
            <Textarea
              id="category-description-en"
              value={form.descriptionEn}
              onChange={(event) => update('descriptionEn', event.target.value)}
              rows={3}
            />
          </FormField>
          <FormField label={t('admin.categoryDescriptionAr')} htmlFor="category-description-ar" className="sm:col-span-2">
            <Textarea
              id="category-description-ar"
              value={form.descriptionAr}
              onChange={(event) => update('descriptionAr', event.target.value)}
              rows={3}
              dir="rtl"
            />
          </FormField>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="category-image">{t('admin.image')}</label>
            <input
              id="category-image"
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={handleImageSelect}
              className="mt-1.5 block w-full text-[12px] text-muted file:me-3 file:rounded-lg file:border-0 file:bg-sand file:px-3 file:py-2 file:text-[11px] file:font-medium file:text-ink"
              aria-label={t('admin.image')}
            />
            <p className="mt-1.5 text-[10px] text-muted">{t('admin.imageHelp')} (JPG, JPEG, PNG, WEBP · max 5MB)</p>
            {imageError && <p className="mt-1.5 text-[11px] text-danger">{imageError}</p>}
          </div>
          {(imagePreview || form.image) && (
            <div className="sm:col-span-2">
              <p className="mb-1.5 text-[10px] uppercase tracking-[0.12em] text-muted">{t('admin.preview')}</p>
              <div className="aspect-[16/9] max-w-xs overflow-hidden rounded-xl bg-sand">
                <ImageWithFallback src={imagePreview || form.image} alt="" className="h-full w-full object-cover" />
              </div>
            </div>
          )}
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={t('admin.deleteCategoryTitle')}
        body={
          deleteTarget
            ? t('admin.deleteCategoryBody', {
                name: localize(language, deleteTarget.nameEn, deleteTarget.nameAr),
              })
            : ''
        }
        confirmLabel={t('common.delete')}
        loading={deleting}
      />
    </div>
  )
}
