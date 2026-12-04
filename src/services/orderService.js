import api from './api'

const clone = (value) => JSON.parse(JSON.stringify(value))

const persistOrders = () => {
  try {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(localOrders))
  } catch {
    // Ignore
  }
}

// Raw guest tokens are never persisted in browser storage (security).
// Access relies on the HttpOnly cookie issued by the backend.

export const normalizeOrder = (o) => {
  if (!o) return null
  const numId = typeof o.id === 'number' ? o.id : parseInt(o.id, 10) || 0
  const orderNumber = o.orderNumber || (numId ? `ORD-${numId}` : String(o.id || 'ORD-1001'))

  const items = Array.isArray(o.items)
    ? o.items.map((i) => ({
        productId: String(i.productId || ''),
        variantId: i.variantId || null,
        nameEn: i.productNameEn || i.nameEn || '',
        nameAr: i.productNameAr || i.nameAr || i.productNameEn || '',
        price: Number(i.price || 0),
        quantity: i.quantity || 1,
        size: i.size || 'M',
        colorEn: i.colorEn || 'Default',
        colorAr: i.colorAr || i.colorEn || 'افتراضي',
        colorHex: i.hex || i.colorHex || '#000000',
        image: i.imageUrl || i.image || '/images/hero-alt.jpg',
      }))
    : []

  return {
    id: orderNumber,
    numericId: numId,
    orderNumber,
    customerName: o.customerName || '',
    customerEmail: (o.customerEmail || '').toLowerCase(),
    phone: o.phone || '',
    date: o.orderDate || o.date || o.createdAt || new Date().toISOString(),
    status: typeof o.status === 'number' ? mapOrderStatus(o.status) : String(o.status || 'pending').toLowerCase(),
    paymentStatus:
      typeof o.paymentStatus === 'number'
        ? mapPaymentStatus(o.paymentStatus)
        : String(o.paymentStatus || 'pending').toLowerCase(),
    paymentMethod: String(o.paymentMethod || 'cod').toLowerCase(),
    shippingMethod: String(o.shippingMethod || 'pending').toLowerCase(),
    shippingConfirmed: o.shippingConfirmed === true || (o.shippingConfirmed !== false && o.shipping != null && o.shipping !== undefined) || (o.shippingConfirmed == null && String(o.shippingMethod || 'pending').toLowerCase() !== 'pending'),
    subtotal: Number(o.subtotal || 0),
    shipping: o.shipping == null && o.shippingCost == null ? null : Number(o.shipping ?? o.shippingCost),
    discount: Number(o.discount || 0),
    total: o.total == null ? null : Number(o.total),
    notes: o.notes || null,
    trackingNumber: o.trackingNumber || null,
    guestAccessToken: o.guestAccessToken || null,
    shippingAddress: {
      line1: o.shippingAddressLine1 || o.shippingAddress?.line1 || '',
      line2: o.shippingAddressLine2 || o.shippingAddress?.line2 || '',
      governorate: o.shippingAddressGovernorate || o.shippingAddress?.governorate || '',
      city: o.shippingAddressCity || o.shippingAddress?.city || '',
      country: o.shippingAddressCountry || o.shippingAddress?.country || 'Egypt',
      postalCode: o.shippingAddressPostalCode || o.shippingAddress?.postalCode || '',
    },
    items,
  }
}

function mapOrderStatus(code) {
  switch (code) {
    case 1:
      return 'pending'
    case 2:
      return 'confirmed'
    case 3:
      return 'processing'
    case 4:
      return 'shipped'
    case 5:
      return 'delivered'
    case 6:
      return 'cancelled'
    default:
      return 'pending'
  }
}

function mapPaymentStatus(code) {
  switch (code) {
    case 1:
      return 'pending'
    case 2:
      return 'paid'
    case 3:
      return 'failed'
    case 4:
      return 'refunded'
    default:
      return 'pending'
  }
}

export const orderService = {
  async list() {
    try {
      // First try admin orders if user is admin, else customer orders
      let data = null
      try {
        data = await api.get('/api/admin/orders')
      } catch {
        data = await api.get('/api/orders')
      }
      const items = Array.isArray(data) ? data : data?.items
      if (Array.isArray(items)) {
        return items.map(normalizeOrder)
      }
    } catch (err) {
      throw err
    }
    return []
  },

  async getById(id) {
    const rawId = String(id).replace(/^ORD-/, '')
    const numId = parseInt(rawId, 10)

    try {
      if (!isNaN(numId)) {
        let order = null
        try {
          order = await api.get(`/api/admin/orders/${numId}`)
        } catch {
          try {
            order = await api.get(`/api/orders/${numId}`)
          } catch {
            // Guest access relies on the HttpOnly cookie (credentials: include).
            try {
              order = await api.get(`/api/orders/guest/${numId}`)
            } catch {
              // Not a guest order or no cookie — leave null
            }
          }
        }
        if (order) return normalizeOrder(order)
      }
    } catch (err) {
      throw err
    }
    return null
  },

  async create(payload) {
    const requestBody = {
      customerName: payload.customerName,
      customerEmail: payload.customerEmail,
      phone: payload.phone,
      shippingAddressLine1: payload.shippingAddress?.line1 || payload.shippingAddress?.address || '',
      shippingAddressLine2: payload.shippingAddress?.line2 || payload.shippingAddress?.apartment || null,
      shippingAddressGovernorate: payload.shippingAddress?.governorate || null,
      shippingAddressCity: payload.shippingAddress?.city || '',
      notes: payload.notes || null,
      items: (payload.items || []).map((item) => ({
        productId: typeof item.productId === 'number' ? item.productId : parseInt(item.productId, 10) || 1,
        variantId: item.variantId || 1,
        quantity: item.quantity || 1,
      })),
    }

    const isGuest = !payload.customerId || payload.customerId === 'guest'
    const endpoint = isGuest ? '/api/orders/guest-checkout' : '/api/orders/checkout'

    try {
      const data = await api.post(endpoint, requestBody)
      const normalized = normalizeOrder(data)
      // Raw guest token is NOT persisted client-side; access relies on HttpOnly cookie.
      return normalized
    } catch (err) {
      throw err
    }
  },

  async updateShipping(id, shippingAmount, changeNotes = null) {
    const rawId = String(id).replace(/^ORD-/, '')
    const numId = parseInt(rawId, 10)
    if (isNaN(numId)) throw new Error('Invalid order id')
    const result = await api.patch(`/api/admin/orders/${numId}/shipping`, {
      shippingAmount: Number(shippingAmount) || 0,
      changeNotes: changeNotes || undefined,
    })
    return normalizeOrder(result)
  },

  async updateStatus(id, status, trackingNumber = null) {
    const rawId = String(id).replace(/^ORD-/, '')
    const numId = parseInt(rawId, 10)

    if (isNaN(numId)) throw new Error('Invalid order id')

    let result
    if (status === 'cancelled') {
      // Only Admin can cancel orders; customers cannot self-cancel.
      result = await api.patch(`/api/admin/orders/${numId}/status`, { status: 'cancelled' })
    } else {
      result = await api.patch(`/api/admin/orders/${numId}/status`, {
        status,
        trackingNumber: trackingNumber || undefined,
      })
    }
    return normalizeOrder(result)
  },
}

export default orderService
