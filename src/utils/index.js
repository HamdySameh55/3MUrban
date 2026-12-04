import clsx from 'clsx'

export const cn = (...inputs) => clsx(inputs)

export const localize = (language, en, ar) => {
  if (language === 'ar') return ar || en || ''
  return en || ar || ''
}

export const formatCurrency = (value, language = 'en') => {
  const locale = language === 'ar' ? 'ar-EG' : 'en-EG'
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'EGP',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0)
}

export const formatDate = (date, language = 'en') => {
  if (!date) return ''
  return new Intl.DateTimeFormat(language === 'ar' ? 'ar-AE' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(date))
}

export const formatDateTime = (date, language = 'en') => {
  if (!date) return ''
  return new Intl.DateTimeFormat(language === 'ar' ? 'ar-AE' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date))
}

export const getInitials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase()

export const slugify = (value = '') =>
  value
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')

export const truncate = (value = '', length = 80) =>
  value.length > length ? `${value.slice(0, length).trim()}…` : value

export const isValidEmail = (value = '') =>
  /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())

export const isValidPhone = (value = '') =>
  /^[+]?[\d\s()-]{7,18}$/.test(value.trim())

export const isValidPostal = (value = '') => /^[A-Za-z0-9\s-]{3,12}$/.test(value.trim())

export const isValidCard = (value = '') => /^\d{16}$/.test(value.replace(/\s/g, ''))

export const isValidExpiry = (value = '') => {
  const match = value.trim().match(/^(\d{2})\s*\/\s*(\d{2})$/)
  if (!match) return false
  const month = Number(match[1])
  const year = 2000 + Number(match[2])
  if (month < 1 || month > 12) return false
  const expiry = new Date(year, month, 1)
  return expiry > new Date()
}

export const isValidCvc = (value = '') => /^\d{3,4}$/.test(value.trim())

export const getStockStatus = (stock) => {
  if (stock <= 0) return 'outOfStock'
  if (stock < 15) return 'lowStock'
  return 'inStock'
}

export const getSalePercent = (price, compareAtPrice) => {
  if (!compareAtPrice || compareAtPrice <= price) return null
  return Math.round(((compareAtPrice - price) / compareAtPrice) * 100)
}

export const downloadCsv = (filename, rows) => {
  const content = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n')
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}
