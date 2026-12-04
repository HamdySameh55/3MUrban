import api from './api'

const clone = (value) => JSON.parse(JSON.stringify(value))

const normalizeUser = (u) => {
  if (!u) return null
  return {
    id: String(u.id),
    numericId: typeof u.id === 'number' ? u.id : parseInt(u.id, 10) || u.id,
    name: u.name || '',
    email: (u.email || '').toLowerCase(),
    role: (u.role || 'Customer').toLowerCase(),
    phone: u.phone || '',
    status: (u.status || 'Active').toLowerCase(),
    joined: u.createdAt || u.joined || new Date().toISOString(),
    city: u.city || '',
    country: u.country || 'Egypt',
    address: u.address || '',
    postalCode: u.postalCode || '',
  }
}

export const authService = {
  async login(email, password) {
    try {
      const data = await api.post('/api/auth/login', {
        email: email.trim().toLowerCase(),
        password,
      })
      return normalizeUser(data)
    } catch (err) {
      if (err.status === 401 || err.code === 'INVALID_CREDENTIALS') {
        const error = new Error('Invalid credentials')
        error.code = 'INVALID_CREDENTIALS'
        throw error
      }
      throw err
    }
  },

  async register(payload) {
    try {
      const data = await api.post('/api/auth/register', {
        name: payload.name.trim(),
        email: payload.email.trim().toLowerCase(),
        password: payload.password,
        phone: payload.phone || '',
      })
      return normalizeUser(data)
    } catch (err) {
      if (err.status === 409 || err.code === 'EMAIL_IN_USE') {
        const error = new Error('Email in use')
        error.code = 'EMAIL_IN_USE'
        throw error
      }
      throw err
    }
  },

  async getCurrentUser() {
    try {
      const data = await api.get('/api/auth/me')
      return normalizeUser(data)
    } catch {
      return null
    }
  },

  async logout() {
    try {
      await api.post('/api/auth/logout')
    } catch {
      // Ignore network errors on logout
    }
  },

  async forgotPassword(email) {
    return { email: email.trim().toLowerCase() }
  },

  async updateProfile(id, payload) {
    return normalizeUser({ id, ...payload })
  },

  async listCustomers() {
    const res = await api.get('/api/admin/users?pageSize=100')
    const items = res?.items || (Array.isArray(res) ? res : [])
    return items.map(normalizeUser)
  },

  async updateUserStatus(id, status) {
    const numId = typeof id === 'number' ? id : parseInt(id, 10)
    if (!isNaN(numId)) {
      const statusCode = status.toLowerCase() === 'active' ? 1 : 2
      return await api.patch(`/api/admin/users/${numId}/status`, {
        status: statusCode,
      })
    }
  },
}

export default authService
