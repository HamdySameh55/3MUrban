import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Check, Image as ImageIcon, Save, Sparkles } from 'lucide-react'
import { useProducts } from '../../contexts/ProductsContext'
import { useLanguage } from '../../contexts/LanguageContext'
import { useToast } from '../../contexts/ToastContext'
import { cn } from '../../utils'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import FormField from '../../components/forms/FormField'
import Input from '../../components/forms/Input'
import ImageWithFallback from '../../components/common/ImageWithFallback'
import ColorWheelPicker from '../../components/common/ColorWheelPicker'

const emptyForm = {
  nameEn: '',
  nameAr: '',
  descriptionEn: '',
  descriptionAr: '',
  price: '',
  compareAtPrice: '',
  category: '',
  variants: [],
  colors: '',
  sizes: 'S, M, L',
  images: '/images/hero-alt.jpg',
  status: 'published',
  isNew: true,
  isBestSeller: false,
  isFeatured: false,
}

export default function AdminProductFormPage() {
  const { productId } = useParams()
  const { t } = useTranslation()
  const { language } = useLanguage()
  const navigate = useNavigate()
  const { products, categories, loading } = useProducts()
  const { addToast } = useToast()

  const isEditing = Boolean(productId)
  const product = isEditing ? products.find((item) => item.id === productId) : null

  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!product) return
    setForm({
      nameEn: product.nameEn || '',
      nameAr: product.nameAr || '',
      descriptionEn: product.descriptionEn || '',
      descriptionAr: product.descriptionAr || '',
      price: String(product.price ?? ''),
      compareAtPrice: product.compareAtPrice ? String(product.compareAtPrice) : '',
      category: product.category || categories[0]?.id || '',
      variants: product.variants || [],
      colors: (product.colors || []).map((color) => color.nameEn).join(', '),
      images: product.images || '/images/hero-alt.jpg',
      status: product.status || 'published',
      isNew: Boolean(product.isNew),
      isBestSeller: Boolean(product.isBestSeller),
      isFeatured: Boolean(product.isFeatured),
    })
  }, [product?.id])

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const next = {}
    if (!form.nameEn.trim()) next.nameEn = t('checkout.validationRequired')
    if (!form.nameAr.trim()) next.nameAr = t('checkout.validationRequired')
    if (!form.descriptionEn.trim()) next.descriptionEn = t('checkout.validationRequired')
    if (!form.price || Number(form.price) <= 0) next.price = t('checkout.validationRequired')
    if (!form.category) next.category = t('checkout.validationRequired')
    if (!form.sizes.trim()) next.sizes = t('checkout.validationRequired')
    if (!form.images.trim()) next.images = t('checkout.validationRequired')
    if (Object.keys(next).length > 0) return

    const payload = {
      nameEn: form.nameEn.trim(),
      nameAr: form.nameAr.trim(),
      descriptionEn: form.descriptionEn.trim(),
      descriptionAr: form.descriptionAr.trim() || form.descriptionEn.trim(),
      price: Number(form.price),
      compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : null,
      category: form.category,
      variants: form.variants,
      sizes: form.sizes.split(',').map((s) => s.trim()).filter(Boolean),
      colors: form.colors.split(',').map((c) => c.trim()).filter(Boolean),
      images: form.images.split('\n').map((i) => i.trim()).filter(Boolean),
      status: form.status,
      isNew: form.isNew,
      isBestSeller: form.isBestSeller,
    }

    setSaving(true)
    try {
      if (isEditing) {
        await updateProduct(product.id, payload)
        addToast(t('admin.productSaved'), 'success')
      } else {
        await createProduct(payload)
        addToast(t('admin.productCreated'), 'success')
      }
      navigate('/admin/products')
    } catch {
      addToast(t('common.somethingWentWrong'), 'error')
    } finally {
      setSaving(false)
    }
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

      <form id="product-form" onSubmit={handleSubmit} className="grid gap-4" noValidate>
        <div className="space-y-4">
          <Input id="product-name-en" value={form.nameEn} onChange={(e) => update('nameEn', e.target.value)} placeholder={t('admin.namePlaceholder')} />
          <Input id="product-name-ar" value={form.nameAr} onChange={(e) => update('nameAr', e.target.value)} dir="rtl" placeholder={t('admin.namePlaceholder')} />
          <Input id="product-price" type="number" min="0" step="0.01" value={form.price} onChange={(e) => update('price', e.target.value)} placeholder={t('admin.pricePlaceholder')} />
          <Input id="product-sizes" value={form.sizes} onChange={(e) => update('sizes', e.target.value)} placeholder="XS, S, M, L, XL" />
          <Input id="product-colors" value={form.colors} onChange={(e) => update('colors', e.target.value)} />
          <Input id="product-images" value={form.images} onChange={(e) => update('images', e.target.value)} rows={4} />
          <Input id="product-stock" type="number" min="0" step="1" value={form.stock} onChange={(e) => update('stock', e.target.value)} />
          <button type="submit">{t('admin.createProduct')}</button>
        </div>
      </form>
    </div>
  )
}