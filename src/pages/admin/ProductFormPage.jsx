import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Check, Image as ImageIcon, Save, Sparkles, Star, Trash2, Upload } from 'lucide-react'
import { useProducts } from '../../contexts/ProductsContext'
import { useLanguage } from '../../contexts/LanguageContext'
import { useToast } from '../../contexts/ToastContext'
import { cn } from '../../utils'
import api from '../../services/api'
import { productService } from '../../services/productService'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import FormField from '../../components/forms/FormField'
import Input, { Select, Textarea } from '../../components/forms/Input'
import ImageWithFallback from '../../components/common/ImageWithFallback'
import ColorWheelPicker from '../../components/common/ColorWheelPicker'

const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

const emptyForm = {
  nameEn: '',
  nameAr: '',
  descriptionEn: '',
  descriptionAr: '',
  price: '',
  compareAtPrice: '',
  category: '',
  status: 'published',
  isNew: true,
  isBestSeller: false,
  isFeatured: false,
}

const newColorKey = () => `new-${Date.now()}-${Math.random().toString(16).slice(2)}`
const colorKey = (color) => (color.id ? `c-${color.id}` : color.key)
const stockKey = (color, sizeId) => `${colorKey(color)}:${sizeId}`
const toStatus = (status) => {
  const value = String(status || '').toLowerCase()
  if (value === 'active' || value === 'published') return 'published'
  if (value === 'archived') return 'archived'
  return 'draft'
}

export default function AdminProductFormPage() {
  const { productId } = useParams()
  const { t } = useTranslation()
  const { language } = useLanguage()
  const navigate = useNavigate()
  const { categories, createProduct, updateProduct, refresh } = useProducts()
  const { addToast } = useToast()

  const isEditing = Boolean(productId)
  const fileInputRef = useRef(null)

  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [loadingProduct, setLoadingProduct] = useState(isEditing)
  const [sizes, setSizes] = useState([])
  const [selectedSizeIds, setSelectedSizeIds] = useState([])
  const [colors, setColors] = useState([])
  const [variants, setVariants] = useState([])
  const [stockDraft, setStockDraft] = useState({})
  const [measurements, setMeasurements] = useState([])
  const [sizeChartEnabled, setSizeChartEnabled] = useState(false)
  const [existingImages, setExistingImages] = useState([])
  const [newImages, setNewImages] = useState([])
  const [primaryImage, setPrimaryImage] = useState(null)
  const [originalStatus, setOriginalStatus] = useState('draft')

  const flagOptions = useMemo(
    () => [
      { key: 'isNew', label: t('admin.isNew') },
      { key: 'isBestSeller', label: t('admin.isBestSeller') },
      { key: 'isFeatured', label: t('admin.isFeatured') },
    ],
    [t],
  )

  useEffect(() => {
    let active = true

    const load = async () => {
      try {
        const sizeList = await api.get('/api/sizes')
        if (!active) return
        setSizes(Array.isArray(sizeList) ? sizeList : [])

        if (!isEditing) {
          const defaults = (Array.isArray(sizeList) ? sizeList : [])
            .filter((size) => ['S', 'M', 'L'].includes(String(size.sizeCode).toUpperCase()))
            .map((size) => Number(size.id))
          setSelectedSizeIds(defaults)
          setLoadingProduct(false)
          return
        }

        const detail = await productService.getAdminById(productId)
        if (!active) return

        const status = toStatus(detail.status)
        setOriginalStatus(status)
        setForm({
          nameEn: detail.nameEn || '',
          nameAr: detail.nameAr || '',
          descriptionEn: detail.descriptionEn || '',
          descriptionAr: detail.descriptionAr || '',
          price: detail.price != null ? String(detail.price) : '',
          compareAtPrice: detail.compareAtPrice != null ? String(detail.compareAtPrice) : '',
          category: detail.categoryId != null ? String(detail.categoryId) : '',
          status,
          isNew: Boolean(detail.isNew),
          isBestSeller: Boolean(detail.isBestSeller),
          isFeatured: Boolean(detail.isFeatured),
        })

        const loadedColors = (detail.colors || []).map((color) => ({
          id: color.id,
          nameEn: color.colorEn || color.nameEn || '',
          nameAr: color.colorAr || color.nameAr || '',
          hex: color.hex || '#1C1C1C',
        }))
        setColors(loadedColors)

        const loadedVariants = detail.variants || []
        setVariants(loadedVariants)

        const stock = {}
        loadedVariants.forEach((variant) => {
          stock[`c-${variant.colorId}:${variant.sizeId}`] = String(variant.stockQuantity ?? 0)
        })
        setStockDraft(stock)

        const variantSizeIds = Array.from(new Set(loadedVariants.map((variant) => Number(variant.sizeId))))
        setSelectedSizeIds(variantSizeIds)
        setMeasurements(Array.isArray(detail.sizeMeasurements) ? detail.sizeMeasurements : [])
        setSizeChartEnabled(Boolean(detail.sizeChartEnabled))

        const loadedImages = (detail.images || []).map((image) => ({
          id: image.id,
          imageUrl: image.imageUrl,
          isPrimary: Boolean(image.isPrimary),
          displayOrder: image.displayOrder ?? 0,
          removed: false,
        }))
        setExistingImages(loadedImages)

        const primary = loadedImages.find((image) => image.isPrimary)
        setPrimaryImage(primary ? { kind: 'existing', id: primary.id } : null)
      } catch (err) {
        if (!active) return
        addToast(err?.message || t('common.somethingWentWrong'), 'error')
      } finally {
        if (active) setLoadingProduct(false)
      }
    }

    load()
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditing, productId])

  const newImagesRef = useRef(newImages)
  useEffect(() => {
    newImagesRef.current = newImages
  }, [newImages])

  useEffect(
    () => () => {
      newImagesRef.current.forEach((image) => URL.revokeObjectURL(image.preview))
    },
    [],
  )

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      if (!current[field] && !current.form) return current
      const next = { ...current }
      delete next[field]
      delete next.form
      return next
    })
  }

  const updateMeasurement = (index, field, value) => {
    setMeasurements((current) => current.map((m, i) => (i === index ? { ...m, [field]: value } : m)))
  }
  const addMeasurement = () => setMeasurements((current) => [...current, { size: '', nameEn: '', nameAr: '', value: '' }])
  const removeMeasurement = (index) => setMeasurements((current) => current.filter((_, i) => i !== index))

  const productSizeOptions = useMemo(
    () => sizes.filter((s) => selectedSizeIds.includes(Number(s.id))).map((s) => s.sizeCode).filter(Boolean),
    [sizes, selectedSizeIds],
  )

  const toggleSize = (sizeId) => {
    setSelectedSizeIds((current) =>
      current.includes(sizeId) ? current.filter((id) => id !== sizeId) : [...current, sizeId],
    )
    setErrors((current) => {
      const next = { ...current }
      delete next.sizes
      return next
    })
  }

  const addColor = (color) => {
    if (!color?.hex) return
    const hex = color.hex.toUpperCase()
    setColors((current) => {
      if (current.some((item) => item.hex.toUpperCase() === hex)) return current
      return [
        ...current,
        {
          key: newColorKey(),
          nameEn: `Color ${current.length + 1}`,
          nameAr: `\u0644\u0648\u0646 ${current.length + 1}`,
          hex,
        },
      ]
    })
    setErrors((current) => {
      const next = { ...current }
      delete next.colors
      return next
    })
  }

  const removeColor = (color) => {
    if (color.id) return
    setColors((current) => current.filter((item) => colorKey(item) !== colorKey(color)))
  }

  const updateStock = (color, sizeId, value) => {
    setStockDraft((current) => ({ ...current, [stockKey(color, sizeId)]: value }))
  }

  const handleFiles = (fileList) => {
    const files = Array.from(fileList || [])
    if (files.length === 0) return

    const accepted = []
    let rejected = false

    files.forEach((file) => {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type) || file.size > MAX_IMAGE_BYTES) {
        rejected = true
        return
      }
      accepted.push({
        key: `img-${Date.now()}-${Math.random().toString(16).slice(2)}`,
        file,
        preview: URL.createObjectURL(file),
      })
    })

    if (rejected) addToast(t('admin.invalidFileType'), 'error')
    if (accepted.length > 0) {
      setNewImages((current) => [...current, ...accepted])
      setPrimaryImage((current) => current || { kind: 'new', key: accepted[0].key })
      setErrors((current) => {
        const next = { ...current }
        delete next.images
        return next
      })
    }

    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const removeExistingImage = (imageId) => {
    setExistingImages((current) =>
      current.map((image) => (image.id === imageId ? { ...image, removed: true, isPrimary: false } : image)),
    )
    setPrimaryImage((current) =>
      current?.kind === 'existing' && current.id === imageId ? null : current,
    )
  }

  const removeNewImage = (key) => {
    setNewImages((current) => {
      const target = current.find((image) => image.key === key)
      if (target) URL.revokeObjectURL(target.preview)
      return current.filter((image) => image.key !== key)
    })
    setPrimaryImage((current) => (current?.kind === 'new' && current.key === key ? null : current))
  }

  const visibleExistingImages = existingImages.filter((image) => !image.removed)
  const visibleImagesCount = visibleExistingImages.length + newImages.length

  const selectedSizes = sizes.filter((size) => selectedSizeIds.includes(Number(size.id)))

  const getVariant = (color, sizeId) => {
    if (!color.id) return null
    return variants.find(
      (variant) => Number(variant.colorId) === Number(color.id) && Number(variant.sizeId) === Number(sizeId),
    )
  }

  const getStockValue = (color, sizeId) => {
    const key = stockKey(color, sizeId)
    if (stockDraft[key] !== undefined) return stockDraft[key]
    const variant = getVariant(color, sizeId)
    return variant ? String(variant.stockQuantity ?? 0) : '0'
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    const next = {}
    if (!form.nameEn.trim()) next.nameEn = t('checkout.validationRequired')
    if (!form.nameAr.trim()) next.nameAr = t('checkout.validationRequired')
    if (!form.descriptionEn.trim()) next.descriptionEn = t('checkout.validationRequired')
    if (!form.price || Number(form.price) <= 0) next.price = t('checkout.validationRequired')
    if (!form.category) next.category = t('checkout.validationRequired')
    if (colors.length === 0) next.colors = t('admin.colorsRequired')
    if (selectedSizeIds.length === 0) next.sizes = t('admin.sizesRequired')
    if (form.status === 'published' && visibleImagesCount === 0) next.images = t('admin.imageRequired')

    if (Object.keys(next).length > 0) {
      setErrors(next)
      addToast(t('admin.fixValidation'), 'error')
      return
    }

    setSaving(true)
    setErrors({})
    let id = isEditing ? Number(productId) : null
    let created = null

    try {
      const deferredPublish = form.status === 'published' && (!isEditing || originalStatus !== 'published')
      const payload = {
        nameEn: form.nameEn.trim(),
        nameAr: form.nameAr.trim(),
        descriptionEn: form.descriptionEn.trim(),
        descriptionAr: form.descriptionAr.trim() || form.descriptionEn.trim(),
        price: Number(form.price),
        compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : null,
        category: form.category,
        status: deferredPublish ? 'draft' : form.status,
        isNew: form.isNew,
        isBestSeller: form.isBestSeller,
        isFeatured: form.isFeatured,
        sizeChartEnabled,
        sizeMeasurements: measurements.filter((m) => (m.nameEn || m.nameAr || '').trim() && (m.value ?? '').toString().trim()),
        colors: colors.map((color) => ({
          nameEn: color.nameEn,
          nameAr: color.nameAr,
          hex: color.hex,
        })),
      }

      if (isEditing) {
        await updateProduct(id, payload)
      } else {
        created = await createProduct(payload)
        id = Number(created?.numericId ?? created?.id)
        if (!id) throw new Error(t('common.somethingWentWrong'))
      }

      // Resolve colour ids (new colours are created one by one).
      // Keep the original colour object so its draft stock key still resolves.
      const resolvedColors = []
      for (const color of colors) {
        if (color.id) {
          resolvedColors.push({ color, colorId: color.id })
          continue
        }

        const createdColor = (created?.colors || []).find(
          (item) => String(item.hex || '').toUpperCase() === color.hex.toUpperCase(),
        )
        if (createdColor?.id) {
          resolvedColors.push({ color, colorId: createdColor.id })
          continue
        }

        const saved = await productService.addColor(id, color)
        resolvedColors.push({ color, colorId: saved.id })
      }

      // Persist the stock matrix.
      for (const { color, colorId } of resolvedColors) {
        for (const size of selectedSizes) {
          const existing = variants.find(
            (variant) =>
              Number(variant.colorId) === Number(colorId) && Number(variant.sizeId) === Number(size.id),
          )
          const stock = Number(getStockValue(color, size.id)) || 0

          if (existing) {
            if (Number(existing.stockQuantity) !== stock) {
              await productService.updateVariantStock(id, existing.id, stock)
            }
          } else {
            await productService.addVariant(id, {
              colorId,
              sizeId: size.id,
              stockQuantity: stock,
            })
          }
        }
      }

      // Upload newly selected files, then remove deleted images.
      const startOrder = visibleExistingImages.length
      for (let index = 0; index < newImages.length; index += 1) {
        const image = newImages[index]
        const isPrimary = primaryImage?.kind === 'new' && primaryImage.key === image.key
        await productService.uploadImage(id, image.file, {
          isPrimary,
          displayOrder: startOrder + index,
        })
      }

      if (primaryImage?.kind === 'existing') {
        const target = visibleExistingImages.find((image) => image.id === primaryImage.id)
        if (target && !target.isPrimary) {
          await productService.setPrimaryImage(id, target.id)
        }
      }

      for (const image of existingImages.filter((item) => item.removed)) {
        await productService.deleteImage(id, image.id)
      }

      if (deferredPublish) {
        await productService.setStatus(id, 'published')
      }

      await refresh()
      addToast(isEditing ? t('admin.productSaved') : t('admin.productCreated'), 'success')
      navigate('/admin/products')
    } catch (err) {
      addToast(err?.message || t('common.somethingWentWrong'), 'error')
      setErrors({ form: err?.message || t('common.somethingWentWrong') })
    } finally {
      setSaving(false)
    }
  }

  if (loadingProduct) {
    return <div className="py-24 text-center text-sm text-muted">{t('common.loading')}</div>
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow={t('admin.manage')}
        title={isEditing ? t('admin.editProduct') : t('admin.addProduct')}
        subtitle={isEditing ? t('admin.productEditSubtitle') : t('admin.productFormSubtitle')}
        backTo="/admin/products"
        backLabel={t('admin.backToProducts')}
        action={
          <button type="submit" form="product-form" disabled={saving} className="btn-primary btn-sm">
            {saving ? (
              <>
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" />
                {t('common.loading')}
              </>
            ) : (
              <>
                <Save className="h-3.5 w-3.5" />
                {isEditing ? t('admin.saveProduct') : t('admin.createProduct')}
              </>
            )}
          </button>
        }
      />

      <form id="product-form" onSubmit={handleSubmit} className="grid gap-4 xl:grid-cols-[1.6fr_1fr]" noValidate>
        <div className="space-y-4">
          {errors.form && (
            <div className="rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 text-[11px] text-danger" role="alert">
              {errors.form}
            </div>
          )}

          <section className="admin-card">
            <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
              {t('admin.productName')}
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={t('admin.productName')} htmlFor="product-name-en" error={errors.nameEn}>
                <Input
                  id="product-name-en"
                  value={form.nameEn}
                  onChange={(event) => update('nameEn', event.target.value)}
                  error={errors.nameEn}
                  placeholder={t('admin.namePlaceholder')}
                />
              </FormField>
              <FormField label={t('admin.productNameAr')} htmlFor="product-name-ar" error={errors.nameAr}>
                <Input
                  id="product-name-ar"
                  value={form.nameAr}
                  onChange={(event) => update('nameAr', event.target.value)}
                  error={errors.nameAr}
                  dir="rtl"
                  placeholder={t('admin.namePlaceholder')}
                />
              </FormField>
              <FormField
                label={t('admin.description')}
                htmlFor="product-description-en"
                error={errors.descriptionEn}
                className="sm:col-span-2"
              >
                <Textarea
                  id="product-description-en"
                  value={form.descriptionEn}
                  onChange={(event) => update('descriptionEn', event.target.value)}
                  error={errors.descriptionEn}
                  placeholder={t('admin.descriptionPlaceholder')}
                  rows={4}
                />
              </FormField>
              <FormField label={t('admin.descriptionAr')} htmlFor="product-description-ar" className="sm:col-span-2">
                <Textarea
                  id="product-description-ar"
                  value={form.descriptionAr}
                  onChange={(event) => update('descriptionAr', event.target.value)}
                  error={errors.descriptionAr}
                  rows={4}
                  dir="rtl"
                />
              </FormField>
            </div>
          </section>

          <section className="admin-card">
            <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
              {t('admin.summary')}
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={t('admin.price')} htmlFor="product-price" error={errors.price}>
                <Input
                  id="product-price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={(event) => update('price', event.target.value)}
                  error={errors.price}
                  placeholder={t('admin.pricePlaceholder')}
                  dir="ltr"
                />
              </FormField>
              <FormField label={t('admin.comparePrice')} htmlFor="product-compare" error={errors.compareAtPrice}>
                <Input
                  id="product-compare"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.compareAtPrice}
                  onChange={(event) => update('compareAtPrice', event.target.value)}
                  error={errors.compareAtPrice}
                  placeholder={t('admin.pricePlaceholder')}
                  dir="ltr"
                />
              </FormField>
              <FormField label={t('admin.category')} htmlFor="product-category" error={errors.category}>
                <Select
                  id="product-category"
                  value={form.category}
                  onChange={(event) => update('category', event.target.value)}
                  error={errors.category}
                >
                  <option value="">{t('common.select')}</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {language === 'ar' ? category.nameAr : category.nameEn}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>
          </section>

          <section className="admin-card">
            <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
              {t('admin.colors')}
            </h3>
            <ColorWheelPicker
              initialHEX={colors[0]?.hex || '#1C1C1C'}
              onColorSelect={addColor}
              allowedColors={colors.map((color) => color.hex)}
              showAlpha={false}
            />
            <div className="mt-4 flex flex-wrap gap-2">
              {colors.length === 0 && <p className="text-[11px] text-muted">{t('admin.noColors')}</p>}
              {colors.map((color) => (
                <span
                  key={colorKey(color)}
                  className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-[10px] text-muted"
                >
                  <span className="h-3 w-3 rounded-full border border-line" style={{ backgroundColor: color.hex }} />
                  {color.hex}
                  {!color.id && (
                    <button
                      type="button"
                      onClick={() => removeColor(color)}
                      className="text-muted transition hover:text-danger"
                      aria-label={t('admin.remove')}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </span>
              ))}
            </div>
            {errors.colors && <p className="mt-2 text-[11px] text-danger">{errors.colors}</p>}
          </section>

          <section className="admin-card">
            <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
              {t('admin.sizes')}
            </h3>
            <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.1em] text-muted">
              {t('admin.selectSizes')}
            </p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {sizes.map((size) => {
                const active = selectedSizeIds.includes(Number(size.id))
                return (
                  <button
                    key={size.id}
                    type="button"
                    onClick={() => toggleSize(Number(size.id))}
                    className={cn(
                      'rounded-lg border px-2 py-2 text-[10px] font-medium uppercase tracking-[0.08em] transition',
                      active
                        ? 'border-ink bg-ink text-white'
                        : 'border-line bg-white text-muted hover:border-muted hover:text-ink',
                    )}
                  >
                    {size.sizeCode}
                  </button>
                )
              })}
            </div>
            {errors.sizes && <p className="mt-2 text-[11px] text-danger">{errors.sizes}</p>}
          </section>

          <section className="admin-card">
            <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
              {t('admin.variantStock')}
            </h3>
            <p className="mb-3 text-[10px] leading-5 text-muted">{t('admin.variantStockHelp')}</p>
            {colors.length === 0 || selectedSizes.length === 0 ? (
              <p className="text-[11px] text-muted">{t('admin.variantStockEmpty')}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-[11px]">
                  <thead>
                    <tr className="border-b border-line text-[9px] uppercase tracking-[0.1em] text-muted">
                      <th className="pb-2 pe-3 font-medium">{t('admin.colors')}</th>
                      {selectedSizes.map((size) => (
                        <th key={size.id} className="pb-2 px-2 font-medium text-center">
                          {size.sizeCode}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {colors.map((color) => (
                      <tr key={colorKey(color)} className="border-b border-line/60 last:border-0">
                        <td className="py-2 pe-3">
                          <span className="inline-flex items-center gap-2 text-muted">
                            <span
                              className="h-3 w-3 rounded-full border border-line"
                              style={{ backgroundColor: color.hex }}
                            />
                            {color.hex}
                          </span>
                        </td>
                        {selectedSizes.map((size) => (
                          <td key={size.id} className="px-1 py-2">
                            <Input
                              type="number"
                              min="0"
                              step="1"
                              value={getStockValue(color, size.id)}
                              onChange={(event) => updateStock(color, size.id, event.target.value)}
                              className="h-8 min-h-8 text-center text-[11px]"
                              dir="ltr"
                              aria-label={`${color.hex} ${size.sizeCode}`}
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="admin-card">
            <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
              {t('admin.productImages')}
            </h3>
            <p className="mb-3 text-[10px] leading-5 text-muted">{t('admin.productImageHelp')}</p>

            <div className="flex flex-wrap gap-3">
              {visibleExistingImages.map((image) => (
                <div key={`existing-${image.id}`} className="w-24">
                  <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-sand">
                    <ImageWithFallback src={image.imageUrl} alt="" className="h-full w-full object-cover" />
                    {primaryImage?.kind === 'existing' && primaryImage.id === image.id && (
                      <span className="absolute start-1 top-1 rounded-full bg-ink/80 px-1.5 py-0.5 text-[8px] uppercase tracking-wide text-white">
                        {t('admin.primary')}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setPrimaryImage({ kind: 'existing', id: image.id })}
                      className="text-[9px] text-muted transition hover:text-ink"
                    >
                      <Star className="inline h-3 w-3" /> {t('admin.setPrimary')}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeExistingImage(image.id)}
                      className="text-muted transition hover:text-danger"
                      aria-label={t('admin.remove')}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              {newImages.map((image) => (
                <div key={image.key} className="w-24">
                  <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-sand">
                    <img src={image.preview} alt="" className="h-full w-full object-cover" />
                    {primaryImage?.kind === 'new' && primaryImage.key === image.key && (
                      <span className="absolute start-1 top-1 rounded-full bg-ink/80 px-1.5 py-0.5 text-[8px] uppercase tracking-wide text-white">
                        {t('admin.primary')}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setPrimaryImage({ kind: 'new', key: image.key })}
                      className="text-[9px] text-muted transition hover:text-ink"
                    >
                      <Star className="inline h-3 w-3" /> {t('admin.setPrimary')}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeNewImage(image.key)}
                      className="text-muted transition hover:text-danger"
                      aria-label={t('admin.remove')}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              {visibleImagesCount === 0 && <p className="text-[11px] text-muted">{t('admin.noImages')}</p>}
            </div>

            {errors.images && <p className="mt-2 text-[11px] text-danger">{errors.images}</p>}

            <div className="mt-4">
              <input
                ref={fileInputRef}
                id="product-images"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="hidden"
                onChange={(event) => handleFiles(event.target.files)}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-border bg-sand px-4 py-2 text-[10px] font-medium uppercase tracking-[0.1em] text-ink transition hover:bg-canvas"
              >
                <Upload className="h-3.5 w-3.5" />
                {t('admin.uploadImages')}
              </button>
            </div>
          </section>
        </div>

        <div className="space-y-4">
          <section className="admin-card">
            <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
              {t('admin.status')}
            </h3>
            <FormField label={t('admin.status')} htmlFor="product-status">
              <Select id="product-status" value={form.status} onChange={(event) => update('status', event.target.value)}>
                <option value="published">{t('admin.published')}</option>
                <option value="draft">{t('admin.draft')}</option>
              </Select>
            </FormField>
            <div className="mt-5">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                {t('admin.flags')}
              </p>
              <div className="space-y-2">
                {flagOptions.map((flag) => (
                  <label
                    key={flag.key}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-line px-3 py-2.5 text-[11px] text-muted transition hover:border-muted"
                  >
                    <span className="relative grid h-4 w-4 shrink-0 place-items-center rounded border border-line bg-white has-[:checked]:border-ink has-[:checked]:bg-ink">
                      <input
                        type="checkbox"
                        checked={Boolean(form[flag.key])}
                        onChange={(event) => update(flag.key, event.target.checked)}
                        className="peer absolute inset-0 cursor-pointer opacity-0"
                      />
                      <Check className="hidden h-2.5 w-2.5 text-white peer-checked:block" />
                    </span>
                    {flag.label}
                  </label>
                ))}
              </div>
            </div>
          </section>

          <section className="admin-card">
            <h3 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
              <ImageIcon className="h-3.5 w-3.5 text-muted" />
              {t('admin.image')}
            </h3>
            <div className="mt-3 aspect-[4/5] overflow-hidden rounded-xl bg-sand">
              <ImageWithFallback
                src={
                  primaryImage?.kind === 'new'
                    ? newImages.find((image) => image.key === primaryImage.key)?.preview || ''
                    : primaryImage?.kind === 'existing'
                      ? visibleExistingImages.find((image) => image.id === primaryImage.id)?.imageUrl || ''
                      : visibleExistingImages[0]?.imageUrl || newImages[0]?.preview || ''
                }
                alt=""
                className="h-full w-full object-cover"
              />
            </div>
            <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-5 text-muted">
              <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-accent" />
              {t('admin.productImageHelp')}
            </p>
          </section>

          <section className="admin-card bg-canvas/50">
            <p className="text-[10px] leading-6 text-muted">{t('admin.productFormSubtitle')}</p>
          </section>
        </div>

        <section className="admin-card xl:col-span-2">
          <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">{t('admin.sizeMeasurements')}</h3>
          <p className="mb-4 text-[10px] leading-5 text-muted">{t('admin.sizeMeasurementsHelp')}</p>
          <label className="mb-4 flex items-center gap-2.5 text-[12px] font-medium text-ink">
            <input type="checkbox" checked={sizeChartEnabled} onChange={(e) => setSizeChartEnabled(e.target.checked)} className="h-4 w-4 rounded border-line" />
            {t('admin.sizeChartEnabled')}
          </label>

          {measurements.length === 0 && <p className="mb-3 text-[11px] text-muted">{t('admin.noMeasurements')}</p>}

          <div className="space-y-3">
            {measurements.map((m, index) => (
              <div key={index} className="grid gap-2 rounded-xl border border-line p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
                <div>
                  <label className="label">{t('admin.measurementSize')}</label>
                  <input
                    className="admin-input mt-1"
                    value={m.size || ''}
                    onChange={(e) => updateMeasurement(index, 'size', e.target.value)}
                    placeholder={t('common.size')}
                    list={`sizes-list-${index}`}
                  />
                  <datalist id={`sizes-list-${index}`}>
                    {productSizeOptions.map((s) => (<option key={s} value={s} />))}
                  </datalist>
                </div>
                <div>
                  <label className="label">{t('admin.measurementNameEn')}</label>
                  <input className="admin-input mt-1" value={m.nameEn || ''} onChange={(e) => updateMeasurement(index, 'nameEn', e.target.value)} placeholder="Chest width" />
                </div>
                <div>
                  <label className="label">{t('admin.measurementNameAr')}</label>
                  <input className="admin-input mt-1" dir="rtl" value={m.nameAr || ''} onChange={(e) => updateMeasurement(index, 'nameAr', e.target.value)} />
                </div>
                <div>
                  <label className="label">{t('admin.measurementValue')}</label>
                  <input className="admin-input mt-1" value={m.value || ''} onChange={(e) => updateMeasurement(index, 'value', e.target.value)} placeholder="52" />
                </div>
                <button type="button" onClick={() => removeMeasurement(index)} className="h-9 rounded-lg border border-line px-3 text-[11px] text-danger hover:bg-[#F7E9E7]">{t('common.remove')}</button>
              </div>
            ))}
          </div>

          <button type="button" onClick={addMeasurement} className="btn-secondary btn-sm mt-4">{t('admin.addMeasurement')}</button>
        </section>
      </form>
    </div>
  )
}
