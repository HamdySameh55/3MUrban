import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { usePersistentState } from '../hooks'
import { useAuth } from './AuthContext'
import { useProducts } from './ProductsContext'
import { useToast } from './ToastContext'
import api from '../services/api'

const CartContext = createContext(null)
// Shipping is not calculated in the cart; no free-shipping thresholds.
export const makeCartKey = (productId, size, colorEn) => `${productId}::${size}::${colorEn}`

const normalizeBackendItem = (item) => ({
  key: `backend::${item.id}`,
  backendId: item.id,
  productId: String(item.productId),
  variantId: item.variantId,
  size: item.size || 'One Size',
  colorEn: item.colorEn || '',
  colorAr: item.colorAr || '',
  colorHex: item.hex || '#000000',
  quantity: item.quantity,
  product: {
    id: String(item.productId),
    nameEn: item.productNameEn || '',
    nameAr: item.productNameAr || '',
    slug: item.productSlug || '',
    price: Number(item.price ?? item.priceSnapshot ?? 0),
    images: item.imageUrl ? [item.imageUrl] : [],
    stock: item.availableStock ?? 0,
  },
})

export function CartProvider({ children }) {
  const [guestEntries, setGuestEntries] = usePersistentState('3murban-cart', [])
  const [backendCart, setBackendCart] = useState(null)
  const [backendLoading, setBackendLoading] = useState(false)
  const { user } = useAuth()
  const { getProductById } = useProducts()
  const { addToast } = useToast()
  const { t } = useTranslation()
  const isCustomer = Boolean(user) && (user.role || '').toLowerCase() === 'customer'

  // Fetch backend cart when authenticated
  const refreshBackendCart = useCallback(async () => {
    if (!isCustomer) return
    setBackendLoading(true)
    try {
      const data = await api.get('/api/cart')
      setBackendCart(data)
    } catch {
      setBackendCart(null)
    } finally {
      setBackendLoading(false)
    }
  }, [isCustomer])

  useEffect(() => {
    if (isCustomer) {
      refreshBackendCart()
    } else {
      setBackendCart(null)
    }
  }, [isCustomer, refreshBackendCart])

  // Merge guest cart into backend cart on login
  useEffect(() => {
    if (!isCustomer) return
    const guest = guestEntries
    if (!guest || guest.length === 0) return

    let cancelled = false
    const doMerge = async () => {
      try {
        // Resolve variantId for each guest entry using product data
        const items = guest
          .map((entry) => {
            const product = getProductById(entry.productId)
            const variant = (product?.variants || []).find(
              (v) =>
                ((v.colorEn || '').toLowerCase() === (entry.colorEn || '').toLowerCase()) &&
                v.size === entry.size,
            ) || (product?.variants || [])[0]
            const variantId = entry.variantId || variant?.id
            if (!variantId) return null
            return { productId: Number(entry.productId), variantId: Number(variantId), quantity: entry.quantity }
          })
          .filter(Boolean)

        if (items.length === 0) {
          setGuestEntries([])
          return
        }

        const mergeOpId = (typeof crypto !== 'undefined' && crypto.randomUUID)
          ? crypto.randomUUID()
          : `merge-${Date.now()}-${Math.random().toString(36).slice(2)}`

        await api.post('/api/cart/merge', { mergeOperationId: mergeOpId, items })
        if (cancelled) return
        setGuestEntries([])
        await refreshBackendCart()
      } catch {
        // Leave guest cart in place on failure; retry later
      }
    }
    doMerge()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCustomer])

  // Guest cart derived items (existing behavior)
  const guestItems = useMemo(
    () =>
      guestEntries
        .map((entry) => {
          const product = getProductById(entry.productId)
          return product ? { ...entry, product } : null
        })
        .filter(Boolean),
    [guestEntries, getProductById],
  )

  // Authenticated cart derived items
  const backendItems = useMemo(() => {
    if (!backendCart?.items) return []
    return backendCart.items.map(normalizeBackendItem)
  }, [backendCart])

  const items = isCustomer ? backendItems : guestItems

  const addItem = useCallback(
    async (product, { size, color, quantity = 1 } = {}) => {
      if (!product) return null
      const selectedSize = size || product.sizes?.[0] || 'One Size'
      const selectedColor = color || product.colors?.[0]
      if (!selectedColor) return null

      if (isCustomer) {
        const variant = (product.variants || []).find(
          (v) =>
            ((v.colorEn || '').toLowerCase() === selectedColor.nameEn?.toLowerCase() ||
              (v.colorAr || '').toLowerCase() === selectedColor.nameAr?.toLowerCase() ||
              (v.hex || '').toLowerCase() === selectedColor.hex?.toLowerCase()) &&
            v.size === selectedSize,
        ) || product.variants?.[0]
        const variantId = variant?.id
        if (!variantId) {
          addToast(t('common.error'), 'error')
          return null
        }
        try {
          const cart = await api.post('/api/cart/items', {
            productId: Number(product.id) || product.numericId,
            variantId: Number(variantId),
            quantity: Math.min(quantity, 10),
          })
          setBackendCart(cart)
          addToast(t('common.addedToCart'), 'success')
          return `backend::${cart?.items?.[cart.items.length - 1]?.id ?? ''}`
        } catch (err) {
          addToast(err?.message || t('common.error'), 'error')
          return null
        }
      }

      // Guest flow (existing)
      const key = makeCartKey(product.id, selectedSize, selectedColor.nameEn)
      const maxQuantity = Math.max(1, Math.min(product.stock || 10, 10))
      const variant = (product.variants || []).find(
        (v) =>
          ((v.colorEn || '').toLowerCase() === selectedColor.nameEn?.toLowerCase() ||
            (v.colorAr || '').toLowerCase() === selectedColor.nameAr?.toLowerCase() ||
            (v.hex || '').toLowerCase() === selectedColor.hex?.toLowerCase()) &&
          v.size === selectedSize,
      ) || product.variants?.[0]
      const variantId = variant?.id || 1

      setGuestEntries((current) => {
        const existing = current.find((entry) => entry.key === key)
        if (existing) {
          return current.map((entry) =>
            entry.key === key
              ? { ...entry, quantity: Math.min(existing.quantity + quantity, maxQuantity), variantId: existing.variantId || variantId }
              : entry,
          )
        }
        return [
          ...current,
          {
            key,
            productId: product.id,
            variantId,
            size: selectedSize,
            colorEn: selectedColor.nameEn,
            colorAr: selectedColor.nameAr,
            colorHex: selectedColor.hex,
            quantity: Math.min(quantity, maxQuantity),
          },
        ]
      })
      addToast(t('common.addedToCart'), 'success')
      return key
    },
    [addToast, setGuestEntries, t, isCustomer],
  )

  const removeItem = useCallback(
    async (key) => {
      if (isCustomer) {
        const item = items.find((i) => i.key === key)
        if (item?.backendId) {
          try {
            const cart = await api.delete(`/api/cart/items/${item.backendId}`)
            setBackendCart(cart)
          } catch (err) {
            addToast(err?.message || t('common.error'), 'error')
          }
        }
        addToast(t('cart.itemRemoved'), 'info')
        return
      }
      setGuestEntries((current) => current.filter((entry) => entry.key !== key))
      addToast(t('cart.itemRemoved'), 'info')
    },
    [addToast, setGuestEntries, t, isCustomer, items],
  )

  const updateQuantity = useCallback(
    async (key, quantity) => {
      if (isCustomer) {
        const item = items.find((i) => i.key === key)
        if (item?.backendId) {
          try {
            const cart = await api.put(`/api/cart/items/${item.backendId}`, { quantity: Number(quantity) })
            setBackendCart(cart)
          } catch (err) {
            addToast(err?.message || t('common.error'), 'error')
          }
        }
        return
      }
      const entry = guestEntries.find((item) => item.key === key)
      const product = entry ? getProductById(entry.productId) : null
      const maxQuantity = Math.max(1, Math.min(product?.stock || 10, 10))
      const nextQuantity = Math.max(1, Math.min(Number(quantity) || 1, maxQuantity))
      setGuestEntries((current) =>
        current.map((item) => (item.key === key ? { ...item, quantity: nextQuantity } : item)),
      )
    },
    [guestEntries, getProductById, setGuestEntries, isCustomer, items, addToast, t],
  )

  const clearCart = useCallback(async () => {
    if (isCustomer) {
      try {
        await api.delete('/api/cart')
      } catch {}
      setBackendCart((prev) => (prev ? { ...prev, items: [], totalItems: 0, subtotal: 0 } : prev))
      return
    }
    setGuestEntries([])
  }, [isCustomer])

  const count = useMemo(() => {
    if (isCustomer) return backendCart?.totalItems ?? items.reduce((s, i) => s + i.quantity, 0)
    return guestEntries.reduce((sum, entry) => sum + entry.quantity, 0)
  }, [isCustomer, backendCart, items, guestEntries])

  const subtotal = useMemo(() => {
    if (isCustomer) return Number(backendCart?.subtotal ?? items.reduce((s, i) => s + i.product.price * i.quantity, 0))
    return items.reduce((sum, item) => sum + item.product.price * item.quantity, 0)
  }, [isCustomer, backendCart, items])

  // Shipping is not calculated in the cart. Shipping cost is agreed upon
  // after contacting the customer on WhatsApp. Cart total = product subtotal only.
  const total = subtotal

  const value = useMemo(
    () => ({
      items,
      count,
      subtotal,
      total,
      backendLoading,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
      isEmpty: items.length === 0,
    }),
    [
      items,
      count,
      subtotal,
      total,
      backendLoading,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
    ],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export const useCart = () => {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart must be used inside CartProvider')
  return context
}
