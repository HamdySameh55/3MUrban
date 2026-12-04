const API_BASE_URL = import.meta.env.VITE_API_URL || ''

export const getCsrfToken = () => {
  if (typeof document === 'undefined') return null
  const match = document.cookie.match(/(?:^|;\s*)3murban_csrf=([^;]+)/)
  return match ? decodeURIComponent(match[1]) : null
}

export async function apiFetch(endpoint, options = {}) {
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`
  const { headers = {}, body, ...customConfig } = options

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData
  const method = (customConfig.method || 'GET').toUpperCase()

  const reqHeaders = {
    ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
    ...headers,
  }

  // Attach double-submit CSRF token for mutating requests
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    const csrfToken = getCsrfToken()
    if (csrfToken) {
      reqHeaders['X-CSRF-Token'] = csrfToken
    }
  }

  const config = {
    method,
    headers: reqHeaders,
    credentials: 'include',
    ...customConfig,
  }

  if (body) {
    config.body = isFormData ? body : typeof body === 'string' ? body : JSON.stringify(body)
  }

  const response = await fetch(url, config)

  if (response.status === 204) {
    return null
  }

  const contentType = response.headers.get('content-type') || ''
  let data = null
  if (contentType.includes('application/json')) {
    try {
      data = await response.json()
    } catch {
      data = null
    }
  } else {
    data = await response.text()
  }

  if (!response.ok) {
    const message =
      (typeof data === 'object' && data !== null && (data.message || data.title || data.error)) ||
      `Request failed with status ${response.status}`
    const error = new Error(message)
    error.status = response.status
    error.code = typeof data === 'object' && data !== null ? data.code || data.title : null
    error.data = data

    if (response.status === 401 && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('3murban:unauthorized'))
    }

    throw error
  }

  return data
}

export const api = {
  get: (url, options) => apiFetch(url, { ...options, method: 'GET' }),
  post: (url, body, options) => apiFetch(url, { ...options, method: 'POST', body }),
  put: (url, body, options) => apiFetch(url, { ...options, method: 'PUT', body }),
  patch: (url, body, options) => apiFetch(url, { ...options, method: 'PATCH', body }),
  delete: (url, options) => apiFetch(url, { ...options, method: 'DELETE' }),
  upload: (url, formData, options) => apiFetch(url, { ...options, method: 'POST', body: formData }),
}

export default api
