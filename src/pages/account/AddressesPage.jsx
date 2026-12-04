import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { MapPin, Pencil, Plus, Trash2, Check } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { usePersistentState } from '../../hooks'
import { countries } from '../../data/countries'
import EmptyState from '../../components/common/EmptyState'
import Modal from '../../components/common/Modal'
import ConfirmDialog from '../../components/common/ConfirmDialog'
import FormField from '../../components/forms/FormField'
import Input, { Select } from '../../components/forms/Input'

const blankForm = (user) => ({
  name: user.name || '',
  phone: user.phone || '',
  line1: '',
  line2: '',
  city: '',
  country: countries[0],
  postalCode: '',
  isDefault: false,
})

export default function AddressesPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { addToast } = useToast()

  const seed = user.address
    ? [
        {
          id: 'address-profile',
          name: user.name,
          phone: user.phone,
          line1: user.address,
          line2: '',
          city: user.city,
          country: user.country || countries[0],
          postalCode: user.postalCode,
          isDefault: true,
        },
      ]
    : []

  const [addresses, setAddresses] = usePersistentState(`3murban-addresses-${user.id}`, seed)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(blankForm(user))
  const [errors, setErrors] = useState({})
  const [deleteTarget, setDeleteTarget] = useState(null)

  const openAdd = () => {
    setEditing(null)
    setForm({ ...blankForm(user), isDefault: addresses.length === 0 })
    setErrors({})
    setModalOpen(true)
  }

  const openEdit = (address) => {
    setEditing(address)
    setForm({ ...address })
    setErrors({})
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

  const handleSave = (event) => {
    event.preventDefault()
    const next = {}
    if (!form.name.trim()) next.name = t('checkout.validationRequired')
    if (!form.line1.trim()) next.line1 = t('checkout.validationRequired')
    if (!form.city.trim()) next.city = t('checkout.validationRequired')
    if (!form.country.trim()) next.country = t('checkout.validationRequired')
    if (!form.postalCode.trim()) next.postalCode = t('checkout.validationRequired')
    setErrors(next)
    if (Object.keys(next).length > 0) return

    const shouldBeDefault = form.isDefault || addresses.length === 0
    setAddresses((current) => {
      if (editing) {
        return current.map((address) =>
          address.id === editing.id
            ? { ...form, id: editing.id, isDefault: shouldBeDefault }
            : { ...address, isDefault: shouldBeDefault ? false : address.isDefault },
        )
      }
      return [
        ...current.map((address) => ({ ...address, isDefault: shouldBeDefault ? false : address.isDefault })),
        { ...form, id: `address-${Date.now()}`, isDefault: shouldBeDefault },
      ]
    })
    setModalOpen(false)
    addToast(t('account.saved'), 'success')
  }

  const setDefault = (id) => {
    setAddresses((current) =>
      current.map((address) => ({ ...address, isDefault: address.id === id })),
    )
    addToast(t('account.saved'), 'success')
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    setAddresses((current) => {
      const remaining = current.filter((address) => address.id !== deleteTarget.id)
      if (remaining.length > 0 && !remaining.some((address) => address.isDefault)) {
        remaining[0] = { ...remaining[0], isDefault: true }
      }
      return remaining
    })
    setDeleteTarget(null)
    addToast(t('account.saved'), 'info')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-medium tracking-[-0.03em] text-ink">{t('account.addressesTitle')}</h2>
          <p className="mt-1.5 text-[12px] text-muted">{t('checkout.deliveryInfoBody')}</p>
        </div>
        <button type="button" onClick={openAdd} className="btn-primary btn-sm">
          <Plus className="h-3.5 w-3.5" />
          {t('account.addAddress')}
        </button>
      </div>

      {addresses.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title={t('account.noAddresses')}
          body={t('checkout.deliveryInfoBody')}
          actionLabel={t('account.addAddress')}
          onAction={openAdd}
          className="rounded-2xl border border-dashed border-line bg-white/50"
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {addresses.map((address) => (
            <article
              key={address.id}
              className="flex flex-col rounded-2xl border border-line bg-white p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-[13px] font-medium text-ink">{address.name}</h3>
                    {address.isDefault && (
                      <span className="badge bg-accent-soft text-accent-dark">{t('account.defaultAddress')}</span>
                    )}
                  </div>
                  {address.phone && <p className="mt-1 text-[11px] text-muted">{address.phone}</p>}
                </div>
                <MapPin className="h-4 w-4 shrink-0 text-muted" />
              </div>

              <div className="mt-3 text-[12px] leading-6 text-muted">
                <p>{address.line1}</p>
                {address.line2 && <p>{address.line2}</p>}
                <p>
                  {address.city}, {address.country} {address.postalCode}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-3.5">
                <button
                  type="button"
                  onClick={() => openEdit(address)}
                  className="inline-flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.08em] text-muted transition hover:text-ink"
                >
                  <Pencil className="h-3 w-3" />
                  {t('common.edit')}
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(address)}
                  className="inline-flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.08em] text-muted transition hover:text-danger"
                >
                  <Trash2 className="h-3 w-3" />
                  {t('common.delete')}
                </button>
                {!address.isDefault && (
                  <button
                    type="button"
                    onClick={() => setDefault(address.id)}
                    className="ms-auto inline-flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.08em] text-accent-dark transition hover:text-ink"
                  >
                    <Check className="h-3 w-3" />
                    {t('account.defaultAddress')}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? t('common.edit') : t('account.addAddress')}
        size="lg"
        footer={
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" className="btn-secondary btn-sm" onClick={() => setModalOpen(false)}>
              {t('common.cancel')}
            </button>
            <button type="submit" form="address-form" className="btn-primary btn-sm">
              {t('common.save')}
            </button>
          </div>
        }
      >
        <form id="address-form" onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2" noValidate>
          <FormField label={t('account.fullName')} htmlFor="address-name" error={errors.name}>
            <Input id="address-name" value={form.name} onChange={(event) => update('name', event.target.value)} error={errors.name} />
          </FormField>
          <FormField label={t('common.phone')} htmlFor="address-phone">
            <Input id="address-phone" type="tel" value={form.phone} onChange={(event) => update('phone', event.target.value)} />
          </FormField>
          <FormField label={t('checkout.address')} htmlFor="address-line1" error={errors.line1} className="sm:col-span-2">
            <Input id="address-line1" value={form.line1} onChange={(event) => update('line1', event.target.value)} error={errors.line1} />
          </FormField>
          <FormField label={t('checkout.apartment')} htmlFor="address-line2" className="sm:col-span-2">
            <Input
              id="address-line2"
              value={form.line2}
              onChange={(event) => update('line2', event.target.value)}
              placeholder={t('common.optional')}
            />
          </FormField>
          <FormField label={t('checkout.city')} htmlFor="address-city" error={errors.city}>
            <Input id="address-city" value={form.city} onChange={(event) => update('city', event.target.value)} error={errors.city} />
          </FormField>
          <FormField label={t('checkout.postalCode')} htmlFor="address-postal" error={errors.postalCode}>
            <Input
              id="address-postal"
              value={form.postalCode}
              onChange={(event) => update('postalCode', event.target.value)}
              error={errors.postalCode}
            />
          </FormField>
          <FormField label={t('checkout.country')} htmlFor="address-country" error={errors.country} className="sm:col-span-2">
            <Select
              id="address-country"
              value={form.country}
              onChange={(event) => update('country', event.target.value)}
              error={errors.country}
            >
              {countries.map((country) => (
                <option key={country} value={country}>
                  {country}
                </option>
              ))}
            </Select>
          </FormField>
          <label className="flex cursor-pointer items-center gap-2.5 text-[11px] text-muted sm:col-span-2">
            <span className="relative grid h-3.5 w-3.5 place-items-center rounded border border-line bg-white has-[:checked]:border-ink has-[:checked]:bg-ink">
              <input
                type="checkbox"
                checked={form.isDefault}
                onChange={(event) => update('isDefault', event.target.checked)}
                className="peer absolute inset-0 cursor-pointer opacity-0"
              />
              <svg viewBox="0 0 10 8" className="hidden h-2 w-2 text-white peer-checked:block" fill="none" aria-hidden="true">
                <path d="M1 4 4 7 9 1" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            {t('account.defaultAddress')}
          </label>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={t('common.delete')}
        body={t('common.delete') + '?'}
        confirmLabel={t('common.delete')}
      />
    </div>
  )
}
