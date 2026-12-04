import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, Check, LockKeyhole, ShoppingBag, Truck } from 'lucide-react'
import { useCart } from '../../contexts/CartContext'
import { useAuth } from '../../contexts/AuthContext'
import { useOrders } from '../../contexts/OrdersContext'
import { useToast } from '../../contexts/ToastContext'
import { useProducts } from '../../contexts/ProductsContext'
import { isValidEmail, isValidPhone } from '../../utils'
import Breadcrumbs from '../../components/common/Breadcrumbs'
import EmptyState from '../../components/common/EmptyState'
import FormField from '../../components/forms/FormField'
import Input, { Select } from '../../components/forms/Input'
import OrderSummary from '../../components/cart/OrderSummary'
import { countries } from '../../data/countries'

export default function CheckoutPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { user, updateProfile } = useAuth()
  const { items, subtotal, clearCart, isEmpty, count } = useCart()
  const { loading: productsLoading } = useProducts()
  const { createOrder } = useOrders()
  const { addToast } = useToast()

  const nameParts = (user?.name || '').split(' ')
  const [form, setForm] = useState({
    firstName: nameParts[0] || '',
    lastName: nameParts.slice(1).join(' ') || '',
    email: user?.email || '',
    phone: user?.phone || '',
    address: user?.address || '',
    apartment: '',
    governorate: user?.governorate || '',
    city: user?.city || '',
    country: user?.country || 'Egypt',
    notes: '',
  })
  const [saveInfo, setSaveInfo] = useState(true)
  const [terms, setTerms] = useState(false)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  const validate = () => {
    const next = {}
    const requiredFields = ['firstName', 'lastName', 'email', 'phone', 'address', 'governorate', 'city', 'country']
    requiredFields.forEach((field) => {
      if (!form[field].trim()) next[field] = 'checkout.validationRequired'
    })
    if (form.email && !isValidEmail(form.email)) next.email = 'checkout.validationEmail'
    if (form.phone && !isValidPhone(form.phone)) next.phone = 'checkout.validationPhone'
    // No 3-digit region code / postal code field; governorate + city/area + address are required.
    if (!terms) next.terms = 'checkout.termsError'

    setErrors(next)
    if (Object.keys(next).length > 0) {
      const firstKey = next.terms && Object.keys(next).length === 1 ? 'terms' : Object.keys(next)[0]
      document.getElementById(`checkout-${firstKey}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return false
    }
    return true
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return // prevent duplicate submissions
    if (!validate()) return
    setSubmitting(true)
    try {
      const order = await createOrder({
        customerId: user?.id || 'guest',
        customerName: `${form.firstName} ${form.lastName}`.trim(),
        customerEmail: form.email.trim().toLowerCase(),
        phone: form.phone,
        items: items.map((item) => ({
          productId: item.productId,
          variantId: item.variantId,
          nameEn: item.product.nameEn,
          nameAr: item.product.nameAr,
          image: item.product.images?.[0],
          price: item.product.price,
          quantity: item.quantity,
          size: item.size,
          colorEn: item.colorEn,
          colorAr: item.colorAr,
        })),
        subtotal,
        paymentMethod: 'cod',
        shippingAddress: {
          line1: form.address,
          line2: form.apartment,
          governorate: form.governorate,
          city: form.city,
          country: form.country,
        },
        notes: form.notes || null,
        trackingNumber: null,
      })

      if (user && saveInfo) {
        try {
          await updateProfile({
            phone: form.phone,
            address: form.address,
            city: form.city,
            country: form.country,
          })
        } catch {
          // Saving contact details is a convenience and should not block checkout.
        }
      }

      clearCart()
      addToast(t('toast.orderPlaced'), 'success')
      navigate(`/checkout/success/${order.id}`)
    } catch {
      addToast(t('common.somethingWentWrong'), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  if (!productsLoading && isEmpty) {
    return (
      <div className="container-luxe py-16">
        <EmptyState
          icon={ShoppingBag}
          title={t('checkout.emptyTitle')}
          body={t('checkout.emptyBody')}
          actionLabel={t('common.continueShopping')}
          actionTo="/shop"
        />
      </div>
    )
  }

  return (
    <div className="container-luxe py-7 sm:py-10">
      <Breadcrumbs
        items={[
          { label: t('nav.home'), to: '/' },
          { label: t('cart.title'), to: '/cart' },
          { label: t('checkout.title') },
        ]}
        className="mb-7"
      />

      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-3">{t('checkout.eyebrow')}</p>
          <h1 className="page-heading">{t('checkout.title')}</h1>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="grid gap-8 lg:grid-cols-[1.55fr_1fr] xl:gap-12">
        <div className="space-y-5">
          <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-ink text-[10px] font-semibold text-white">1</span>
              <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-ink">{t('checkout.contact')}</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={t('checkout.firstName')} htmlFor="checkout-firstName" required error={errors.firstName && t(errors.firstName)}>
                <Input id="checkout-firstName" value={form.firstName} onChange={(e) => update('firstName', e.target.value)} error={errors.firstName} autoComplete="given-name" />
              </FormField>
              <FormField label={t('checkout.lastName')} htmlFor="checkout-lastName" required error={errors.lastName && t(errors.lastName)}>
                <Input id="checkout-lastName" value={form.lastName} onChange={(e) => update('lastName', e.target.value)} error={errors.lastName} autoComplete="family-name" />
              </FormField>
              <FormField label={t('checkout.email')} htmlFor="checkout-email" required error={errors.email && t(errors.email)}>
                <Input id="checkout-email" type="email" value={form.email} onChange={(e) => update('email', e.target.value)} error={errors.email} autoComplete="email" placeholder={t('auth.emailPlaceholder')} />
              </FormField>
              <FormField label={t('checkout.whatsapp')} htmlFor="checkout-phone" required error={errors.phone && t(errors.phone)} hint={t('checkout.whatsappHint')}>
                <Input id="checkout-phone" type="tel" value={form.phone} onChange={(e) => update('phone', e.target.value)} error={errors.phone} autoComplete="tel" placeholder="01XXXXXXXXX" />
              </FormField>
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-ink text-[10px] font-semibold text-white">2</span>
              <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-ink">{t('checkout.shipping')}</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={t('checkout.address')} htmlFor="checkout-address" required error={errors.address && t(errors.address)} className="sm:col-span-2">
                <Input id="checkout-address" value={form.address} onChange={(e) => update('address', e.target.value)} error={errors.address} autoComplete="address-line1" />
              </FormField>
              <FormField label={t('checkout.apartment')} htmlFor="checkout-apartment" className="sm:col-span-2">
                <Input id="checkout-apartment" value={form.apartment} onChange={(e) => update('apartment', e.target.value)} autoComplete="address-line2" placeholder={t('common.optional')} />
              </FormField>
              <FormField label={t('checkout.governorate')} htmlFor="checkout-governorate" required error={errors.governorate && t(errors.governorate)}>
                <Input id="checkout-governorate" value={form.governorate} onChange={(e) => update('governorate', e.target.value)} error={errors.governorate} autoComplete="address-level1" />
              </FormField>
              <FormField label={t('checkout.city')} htmlFor="checkout-city" required error={errors.city && t(errors.city)}>
                <Input id="checkout-city" value={form.city} onChange={(e) => update('city', e.target.value)} error={errors.city} autoComplete="address-level2" />
              </FormField>
              <FormField label={t('checkout.country')} htmlFor="checkout-country" required error={errors.country && t(errors.country)} className="sm:col-span-2">
                <Select id="checkout-country" value={form.country} onChange={(e) => update('country', e.target.value)} error={errors.country} autoComplete="country-name">
                  {countries.map((country) => (<option key={country} value={country}>{country}</option>))}
                </Select>
              </FormField>
              <FormField label={t('checkout.orderNotes')} htmlFor="checkout-notes" className="sm:col-span-2">
                <Input id="checkout-notes" value={form.notes} onChange={(e) => update('notes', e.target.value)} placeholder={t('common.optional')} />
              </FormField>
            </div>

            <label className="mt-5 flex cursor-pointer items-start gap-2.5 text-[12px] text-muted">
              <span className="relative mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded border border-line bg-white has-[:checked]:border-ink has-[:checked]:bg-ink">
                <input type="checkbox" checked={saveInfo} onChange={(e) => setSaveInfo(e.target.checked)} className="peer absolute inset-0 cursor-pointer opacity-0" />
                <Check className="hidden h-2.5 w-2.5 text-white peer-checked:block" />
              </span>
              {t('checkout.saveInfo')}
            </label>
          </section>

          <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-ink text-[10px] font-semibold text-white">3</span>
              <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-ink">{t('checkout.payment')}</h2>
            </div>

            <div className="space-y-2.5">
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-ink bg-canvas/70 px-4 py-3.5">
                <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full border border-ink">
                  <input type="radio" name="paymentMethod" value="cod" checked readOnly className="sr-only" />
                  <span className="h-2 w-2 rounded-full bg-ink" />
                </span>
                <Truck className="h-4 w-4 text-muted" strokeWidth={1.6} />
                <span className="text-[12px] font-medium text-ink">{t('checkout.cod')}</span>
              </label>
            </div>

            <div className="mt-5 rounded-xl bg-canvas px-4 py-3 text-[10px] leading-5 text-muted">
              {t('checkout.codNotice')}
            </div>
          </section>

          <Link to="/cart" className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted transition hover:text-ink">
            <ArrowLeft className="h-3.5 w-3.5 rtl-flip" />
            {t('checkout.editBag')}
          </Link>
        </div>

        <div className="lg:sticky lg:top-28 lg:self-start">
          <OrderSummary showItems>
            <div className="mt-6 space-y-4">
              <label id="checkout-terms" className="flex cursor-pointer items-start gap-2.5 text-[11px] leading-5 text-muted">
                <span className="relative mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded border border-line bg-white has-[:checked]:border-ink has-[:checked]:bg-ink">
                  <input
                    type="checkbox"
                    checked={terms}
                    onChange={(e) => { setTerms(e.target.checked); setErrors((current) => { const next = { ...current }; delete next.terms; return next }) }}
                    className="peer absolute inset-0 cursor-pointer opacity-0"
                  />
                  <Check className="hidden h-2.5 w-2.5 text-white peer-checked:block" />
                </span>
                <span>
                  {t('checkout.terms')}{' '}
                  <Link to="/info/terms" className="text-ink underline decoration-line underline-offset-2">{t('footer.terms')}</Link>
                </span>
              </label>
              {errors.terms && <p className="text-[11px] text-danger">{t(errors.terms)}</p>}

              <button type="submit" disabled={submitting} className="btn-primary w-full">
                {submitting ? (
                  <><span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" />{t('checkout.placing')}</>
                ) : (
                  <><LockKeyhole className="h-4 w-4" />{t('checkout.placeOrder')}</>
                )}
              </button>
              <p className="flex items-center justify-center gap-1.5 text-[10px] text-muted"><LockKeyhole className="h-3 w-3" />{t('cart.secure')}</p>
            </div>
          </OrderSummary>

          <div className="mt-4 rounded-2xl border border-line bg-white p-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink">{t('checkout.shipping')}</p>
            <p className="mt-2 text-[11px] leading-6 text-muted">{t('checkout.whatsappNote')}</p>
            <p className="mt-2 text-[11px] leading-6 text-muted">{t('cart.shippingPending')}</p>
          </div>
        </div>
      </form>
    </div>
  )
}
