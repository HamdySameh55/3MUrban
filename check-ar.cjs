const fs = require('fs')

const en = JSON.parse(fs.readFileSync('src/i18n/locales/en/translation.json', 'utf8'))
const ar = JSON.parse(fs.readFileSync('src/i18n/locales/ar/translation.json', 'utf8'))

const flatten = (obj, prefix = '') =>
  Object.entries(obj).flatMap(([key, value]) => {
    const next = prefix ? `${prefix}.${key}` : key
    return value && typeof value === 'object' && !Array.isArray(value)
      ? flatten(value, next)
      : [next]
  })

const enKeys = new Set(flatten(en))
const arKeys = new Set(flatten(ar))

const missingAr = [...enKeys].filter((key) => !arKeys.has(key))
const extraAr = [...arKeys].filter((key) => !enKeys.has(key))

console.log('Missing in ar:', missingAr.length ? missingAr.join(', ') : 'none')
console.log('Extra in ar:', extraAr.length ? extraAr.join(', ') : 'none')
