import api from './api'

export const adminService = {
  async getDashboardSummary() {
    try {
      return await api.get('/api/admin/dashboard/summary')
    } catch {
      return null
    }
  },

  async getStoreSettings() {
    return await api.get('/api/admin/store-settings')
  },

  async updateStoreSetting(key, payload) {
    return await api.put(`/api/admin/store-settings/${encodeURIComponent(key)}`, payload)
  },

  async getShippingMethods() {
    return await api.get('/api/admin/shipping-methods')
  },

  async createShippingMethod(payload) {
    return await api.post('/api/admin/shipping-methods', payload)
  },

  async updateShippingMethod(id, payload) {
    return await api.put(`/api/admin/shipping-methods/${id}`, payload)
  },

  async deleteShippingMethod(id) {
    return await api.delete(`/api/admin/shipping-methods/${id}`)
  },

  async getUsers(params = {}) {
    const query = new URLSearchParams()
    if (params.role) query.append('role', params.role)
    if (params.status) query.append('status', params.status)
    if (params.search) query.append('search', params.search)
    if (params.page) query.append('page', params.page)
    if (params.pageSize) query.append('pageSize', params.pageSize)
    return await api.get(`/api/admin/users?${query.toString()}`)
  },

  async updateUserStatus(id, status) {
    const statusCode = typeof status === 'number' ? status : status.toLowerCase() === 'active' ? 1 : 2
    return await api.patch(`/api/admin/users/${id}/status`, { status: statusCode })
  },

  async createAdmin(payload) {
    return await api.post('/api/admin/users', payload)
  },
}

export default adminService
