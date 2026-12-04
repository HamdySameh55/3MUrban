import api from './api'
const clone = (value) => JSON.parse(JSON.stringify(value))

// Normalize backend product DTO into frontend format
const STATUS_TO_VALUE = { published: 0, active: 0, draft: 1, archived: 2 }

const normalizeStatus = (status) => {
  if (typeof status === 'number') {
    return status === 0 ? 'published' : status === 1 ? 'draft' : 'archived'
  }
  const normalized = String(status || 'draft').toLowerCase()
  return normalized === 'active' ? 'published' : normalized
}

const normalizeProduct = (p) => {
  if (!p) return null

  // Process images
  let images = []
  if (Array.isArray(p.images) && p.images.length > 0) {
    images = p.images.map((img) => (typeof img === 'string' ? img : img.imageUrl)).filter(Boolean)
  } else if (p.primaryImageUrl) {
    images = [p.primaryImageUrl]
  } else if (p.images && typeof p.images === 'string') {
    images = [p.images]
  } else {
    images = ['/images/hero-alt.jpg']
  }

  // Process colors
  let colors = []
  if (Array.isArray(p.availableColors) && p.availableColors.length > 0) {
    colors = p.availableColors.map((c) => ({
      id: c.id,
      nameEn: c.colorEn || c.nameEn || '',
      nameAr: c.colorAr || c.nameAr || '',
      hex: c.hex || '#000000',
    }))
  } else if (Array.isArray(p.colors) && p.colors.length > 0) {
    colors = p.colors.map((c) =>
      typeof c === 'string'
        ? { nameEn: c, nameAr: c, hex: '#000000' }
        : { id: c.id, nameEn: c.nameEn || c.colorEn || '', nameAr: c.nameAr || c.colorAr || '', hex: c.hex || '#000000' },
    )
  }

  // Process sizes
  let sizes = []
  if (Array.isArray(p.availableSizes) && p.availableSizes.length > 0) {
    sizes = p.availableSizes
  } else if (Array.isArray(p.sizes) && p.sizes.length > 0) {
    sizes = p.sizes
  } else {
    sizes = ['S', 'M', 'L']
  }

  // Process variants
  let variants = []
  if (Array.isArray(p.variants) && p.variants.length > 0) {
    variants = p.variants.map((v) => ({
      id: v.id,
      colorEn: v.colorEn || v.color || '',
      colorAr: v.colorAr || '',
      hex: v.hex || '#000000',
      size: v.sizeCode || v.size || '',
      stock: v.stockQuantity ?? v.stock ?? 0,
      sku: v.sku || '',
      stockPerSize: v.stockPerSize || {
        [v.sizeCode || v.size || 'S']: v.stockQuantity ?? 0,
      },
    }))

    // If colors or sizes were empty, populate from variants
    if (colors.length === 0) {
      const colorMap = new Map()
      variants.forEach((v) => {
        if (v.colorEn && !colorMap.has(v.colorEn.toLowerCase())) {
          colorMap.set(v.colorEn.toLowerCase(), {
            nameEn: v.colorEn,
            nameAr: v.colorAr || v.colorEn,
            hex: v.hex,
          })
        }
      })
      colors = Array.from(colorMap.values())
    }

    if (sizes.length === 0 || (sizes.length === 3 && sizes[0] === 'S' && variants.some((v) => v.size && !sizes.includes(v.size)))) {
      const sizeSet = new Set()
      variants.forEach((v) => {
        if (v.size) sizeSet.add(v.size)
      })
      if (sizeSet.size > 0) sizes = Array.from(sizeSet)
    }
  }

  const price = Number(p.basePrice ?? p.price ?? 0)
  const compareAtPrice = p.compareAtPrice ? Number(p.compareAtPrice) : null
  const stock = p.totalStock ?? p.stock ?? 0

  return {
    id: String(p.id),
    numericId: typeof p.id === 'number' ? p.id : parseInt(p.id, 10) || p.id,
    slug: p.slug || `product-${p.id}`,
    nameEn: p.nameEn || '',
    nameAr: p.nameAr || p.nameEn || '',
    descriptionEn: p.descriptionEn || p.shortDescriptionEn || '',
    descriptionAr: p.descriptionAr || p.shortDescriptionAr || '',
    price,
    compareAtPrice,
    category: String(p.categoryId ?? p.category ?? '1'),
    categorySlug: p.categorySlug || '',
    stock,
    images,
    colors,
    sizes,
    variants,
    sizeMeasurements: Array.isArray(p.sizeMeasurements) ? p.sizeMeasurements : [],
    isNew: Boolean(p.isNew),
    isBestSeller: Boolean(p.isBestSeller),
    isFeatured: Boolean(p.isFeatured),
    sizeChartEnabled: Boolean(p.sizeChartEnabled),
    status: normalizeStatus(p.status),
    rating: p.rating || 0,
    reviewsCount: p.reviewsCount || 0,
    sold: p.sold || 0,
    createdAt: p.createdAt || new Date().toISOString(),
  }
}

const normalizeCategory = (c) => {
  if (!c) return null
  return {
    id: String(c.id),
    numericId: typeof c.id === 'number' ? c.id : parseInt(c.id, 10) || c.id,
    slug: c.slug || `category-${c.id}`,
    nameEn: c.nameEn || '',
    nameAr: c.nameAr || c.nameEn || '',
    descriptionEn: c.descriptionEn || '',
    descriptionAr: c.descriptionAr || '',
    image: c.imageUrl || c.image || '/images/editorial.jpg',
    order: c.displayOrder || c.order || 1,
    featured: c.featured ?? true,
    isActive: c.isActive ?? true,
  }
}

// Helper: get effective stock for a specific color/size combination
export const getStockForVariant = (product, colorName, size) => {
  if (!product) return 0
  if (Array.isArray(product.variants) && product.variants.length > 0) {
    const variant = product.variants.find(
      (v) =>
        ((v.colorEn || '').toLowerCase() === colorName?.toLowerCase() ||
          (v.colorAr || '').toLowerCase() === colorName?.toLowerCase()) &&
        v.size === size,
    )
    if (variant) return variant.stock
    // Also check stockPerSize fallback
    const colorGroup = product.variants.find(
      (v) =>
        (v.colorEn || '').toLowerCase() === colorName?.toLowerCase() ||
        (v.colorAr || '').toLowerCase() === colorName?.toLowerCase(),
    )
    if (colorGroup?.stockPerSize?.[size] !== undefined) {
      return colorGroup.stockPerSize[size]
    }
  }
  return product.stock || 0
}

// Helper: check if color/size combination is available
export const isVariantAvailable = (product, colorName, size) => {
  return getStockForVariant(product, colorName, size) > 0
}

export const productService = {
  async list(params = {}) {
    try {
      const query = new URLSearchParams()
      if (params.page) query.append('page', params.page)
      query.append('pageSize', params.pageSize || '100')
      if (params.categoryId) query.append('categoryId', params.categoryId)
      if (params.search) query.append('search', params.search)
      if (params.sortBy) query.append('sortBy', params.sortBy)

      const res = await api.get(`/api/products?${query.toString()}`)
      const items = res?.items || (Array.isArray(res) ? res : [])
      if (items.length > 0) {
        return items.map(normalizeProduct)
      }
    } catch (err) {
      throw err
    }
    return []
  },

  async getBySlug(slug) {
    try {
      const data = await api.get(`/api/products/${slug}`)
      if (data) return normalizeProduct(data)
    } catch (err) {
      if (import.meta.env.DEV) {
        const found = mockProducts.find((p) => p.slug === slug || String(p.id) === slug)
        return found ? normalizeProduct(found) : null
      }
      throw err
    }
    return null
  },

  async getById(id) {
    try {
      const data = await api.get(`/api/products/${id}`)
      if (data) return normalizeProduct(data)
    } catch (err) {
      if (import.meta.env.DEV) {
        const found = mockProducts.find((p) => String(p.id) === String(id) || p.slug === id)
        return found ? normalizeProduct(found) : null
      }
      throw err
    }
    return null
  },

  async create(payload) {
    try {
      const catId = parseInt(payload.category, 10) || 1
      const price = Number(payload.price)
      const compareAtPrice = payload.compareAtPrice ? Number(payload.compareAtPrice) : null

      const requestBody = {
        categoryId: catId,
        slug: payload.slug,
        nameEn: payload.nameEn,
        nameAr: payload.nameAr,
        shortDescriptionEn: payload.descriptionEn?.slice(0, 200),
        shortDescriptionAr: payload.descriptionAr?.slice(0, 200),
        descriptionEn: payload.descriptionEn || '',
        descriptionAr: payload.descriptionAr || '',
        price,
        compareAtPrice,
        isNew: Boolean(payload.isNew),
        isBestSeller: Boolean(payload.isBestSeller),
        isFeatured: Boolean(payload.isFeatured),
        sizeChartEnabled: Boolean(payload.sizeChartEnabled),
        status: STATUS_TO_VALUE[payload.status] ?? 0,
        sizeMeasurements: Array.isArray(payload.sizeMeasurements) ? payload.sizeMeasurements : [],
        colors: (payload.colors || []).map((c, idx) => ({
          colorEn: typeof c === 'string' ? `Color ${idx + 1}` : c.nameEn || c.colorEn || `Color ${idx + 1}`,
          colorAr: typeof c === 'string' ? `Color ${idx + 1}` : c.nameAr || c.colorAr || `Color ${idx + 1}`,
          hex: typeof c === 'string' ? (c.startsWith('#') ? c : '#111111') : c.hex || '#111111',
        })),
      }

      const created = await api.post('/api/admin/products', requestBody)
      return normalizeProduct(created)
    } catch (err) {
      throw err
    }
  },

  async update(id, payload) {
    const numId = typeof id === 'number' ? id : parseInt(id, 10)
    try {
      if (!isNaN(numId)) {
        const catId = parseInt(payload.category, 10) || 1
        const requestBody = {
          categoryId: catId,
          slug: payload.slug,
          nameEn: payload.nameEn,
          nameAr: payload.nameAr,
          shortDescriptionEn: payload.descriptionEn?.slice(0, 200),
          shortDescriptionAr: payload.descriptionAr?.slice(0, 200),
          descriptionEn: payload.descriptionEn || '',
          descriptionAr: payload.descriptionAr || '',
          price: Number(payload.price),
          compareAtPrice: payload.compareAtPrice ? Number(payload.compareAtPrice) : null,
          isNew: Boolean(payload.isNew),
          isBestSeller: Boolean(payload.isBestSeller),
          isFeatured: Boolean(payload.isFeatured),
          sizeChartEnabled: Boolean(payload.sizeChartEnabled),
          status: STATUS_TO_VALUE[payload.status] ?? 0,
          sizeMeasurements: Array.isArray(payload.sizeMeasurements) ? payload.sizeMeasurements : [],
        }
        const updated = await api.put(`/api/admin/products/${numId}`, requestBody)
        return normalizeProduct(updated)
      }
    } catch (err) {
      throw err
    }
    throw new Error('Product not found')
  },

  async remove(id) {
    const numId = typeof id === 'number' ? id : parseInt(id, 10)
    try {
      if (!isNaN(numId)) {
        await api.delete(`/api/admin/products/${numId}`)
        return
      }
    } catch (err) {
      throw err
    }
  },

  async uploadImage(productId, file, { isPrimary = false, displayOrder = 0, colorId = null } = {}) {
    const numId = typeof productId === 'number' ? productId : parseInt(productId, 10)
    const formData = new FormData()
    formData.append('file', file)
    formData.append('isPrimary', String(isPrimary))
    formData.append('displayOrder', String(displayOrder))
    if (colorId) formData.append('colorId', String(colorId))

    return await api.upload(`/api/admin/products/${numId}/images`, formData)
  },

  async getAdminById(id) {
    const numId = typeof id === 'number' ? id : parseInt(id, 10)
    if (isNaN(numId)) throw new Error('Product not found')
    return await api.get(`/api/admin/products/${numId}`)
  },

  async addColor(productId, payload) {
    const numId = typeof productId === 'number' ? productId : parseInt(productId, 10)
    return await api.post(`/api/admin/products/${numId}/colors`, {
      colorEn: payload.nameEn,
      colorAr: payload.nameAr || payload.nameEn,
      hex: payload.hex,
    })
  },

  async addVariant(productId, payload) {
    const numId = typeof productId === 'number' ? productId : parseInt(productId, 10)
    return await api.post(`/api/admin/products/${numId}/variants`, {
      colorId: Number(payload.colorId),
      sizeId: Number(payload.sizeId),
      stockQuantity: Number(payload.stockQuantity) || 0,
    })
  },

  async updateVariantStock(productId, variantId, stockQuantity) {
    const numId = typeof productId === 'number' ? productId : parseInt(productId, 10)
    return await api.patch(`/api/admin/products/${numId}/variants/${variantId}/stock`, {
      stockQuantity: Number(stockQuantity) || 0,
    })
  },

  async setStatus(productId, status) {
    const numId = typeof productId === 'number' ? productId : parseInt(productId, 10)
    return await api.patch(`/api/admin/products/${numId}/status`, {
      status: STATUS_TO_VALUE[status] ?? 1,
    })
  },

  async setPrimaryImage(productId, imageId) {
    const numId = typeof productId === 'number' ? productId : parseInt(productId, 10)
    return await api.patch(`/api/admin/products/${numId}/images/${imageId}/primary`, {})
  },

  async deleteImage(productId, imageId) {
    const numId = typeof productId === 'number' ? productId : parseInt(productId, 10)
    return await api.delete(`/api/admin/products/${numId}/images/${imageId}`)
  },

  async listCategories() {
    try {
      const data = await api.get('/api/categories')
      if (Array.isArray(data)) {
        return data.map(normalizeCategory)
      }
    } catch (err) {
      throw err
    }
    return []
  },

  async createCategory(payload) {
    try {
      const created = await api.post('/api/admin/categories', {
        nameEn: payload.nameEn,
        nameAr: payload.nameAr || payload.nameEn,
        slug: payload.slug || payload.nameEn?.toLowerCase().replace(/\s+/g, '-'),
        descriptionEn: payload.descriptionEn || '',
        descriptionAr: payload.descriptionAr || '',
        displayOrder: payload.order || 1,
        imageUrl: payload.image || '/images/editorial.jpg',
      })
      return normalizeCategory(created)
    } catch (err) {
      throw err
    }
  },

  async updateCategory(id, payload) {
    const numId = typeof id === 'number' ? id : parseInt(id, 10)
    try {
      if (!isNaN(numId)) {
        const updated = await api.put(`/api/admin/categories/${numId}`, {
          nameEn: payload.nameEn,
          nameAr: payload.nameAr,
          slug: payload.slug,
          descriptionEn: payload.descriptionEn,
          descriptionAr: payload.descriptionAr,
          displayOrder: payload.order || 1,
          imageUrl: payload.image,
          isActive: payload.isActive ?? true,
        })
        return normalizeCategory(updated)
      }
    } catch (err) {
      throw err
    }
    throw new Error('Category not found')
  },

  async uploadCategoryImage(id, file) {
    const numId = typeof id === 'number' ? id : parseInt(id, 10)
    if (isNaN(numId)) throw new Error('Invalid category id')
    const formData = new FormData()
    formData.append('file', file)
    const updated = await api.patch(`/api/admin/categories/${numId}/image`, formData)
    return normalizeCategory(updated)
  },

  async removeCategory(id) {
    const numId = typeof id === 'number' ? id : parseInt(id, 10)
    try {
      if (!isNaN(numId)) {
        await api.delete(`/api/admin/categories/${numId}`)
        return
      }
    } catch (err) {
      throw err
    }
  },
}

export default productService
