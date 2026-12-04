import api from './api'

export const cmsService = {
  async getHomepageContent() {
    try {
      return await api.get('/api/homepage/content')
    } catch {
      return { heroSlides: [], tickerEnabled: false, announcements: [] }
    }
  },
  async getHeroSlides() {
    try {
      return await api.get('/api/admin/cms/hero-slides')
    } catch {
      return []
    }
  },
  async createHeroSlide(payload) {
    return await api.post('/api/admin/cms/hero-slides', payload)
  },
  async updateHeroSlide(id, payload) {
    return await api.put(`/api/admin/cms/hero-slides/${id}`, payload)
  },
  async uploadHeroImage(id, file) {
    const formData = new FormData()
    formData.append('file', file)
    return await api.upload(`/api/admin/cms/hero-slides/${id}/image`, formData)
  },
  async deleteHeroSlide(id) {
    return await api.delete(`/api/admin/cms/hero-slides/${id}`)
  },
  async getTickerEnabled() {
    try {
      const data = await api.get('/api/admin/cms/ticker/enabled')
      return data?.enabled ?? false
    } catch {
      return false
    }
  },
  async setTickerEnabled(enabled) {
    return await api.put('/api/admin/cms/ticker/enabled', enabled)
  },
  async getAnnouncements() {
    try {
      return await api.get('/api/admin/cms/announcements')
    } catch {
      return []
    }
  },
  async createAnnouncement(payload) {
    return await api.post('/api/admin/cms/announcements', payload)
  },
  async updateAnnouncement(id, payload) {
    return await api.put(`/api/admin/cms/announcements/${id}`, payload)
  },
  async deleteAnnouncement(id) {
    return await api.delete(`/api/admin/cms/announcements/${id}`)
  },
  async getSizeGuides() {
    try { return await api.get('/api/admin/cms/size-guides') } catch { return [] }
  },
  async createSizeGuide(payload) {
    return await api.post('/api/admin/cms/size-guides', payload)
  },
  async updateSizeGuide(id, payload) {
    return await api.put(`/api/admin/cms/size-guides/${id}`, payload)
  },
  async deleteSizeGuide(id) {
    return await api.delete(`/api/admin/cms/size-guides/${id}`)
  },
  async uploadSizeGuideImage(id, file) {
    const formData = new FormData()
    formData.append('file', file)
    return await api.upload(`/api/admin/cms/size-guides/${id}/image`, formData)
  },
  async getPublicSizeGuides() {
    try { return await api.get('/api/homepage/size-guides') } catch { return [] }
  },
}

export default cmsService