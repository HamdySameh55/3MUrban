const fs = require('fs')
const path = require('path')

const en = JSON.parse(fs.readFileSync('src/i18n/locales/en/translation.json', 'utf8'))
const get = (obj, key) => key.split('.').reduce((acc, part) => (acc ? acc[part] : undefined), obj)
const files = []

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full)
    else if (/\.(jsx|js)$/.test(entry.name)) files.push(full)
  }
}

walk('src')

const missing = new Set()
const re = /\bt\(\s*['"]([^'"]+)['"]/g

for (const file of files) {
  const source = fs.readFileSync(file, 'utf8')
  let match
  while ((match = re.exec(source))) {
    if (match[1].includes('{{')) continue
    if (get(en, match[1]) === undefined) missing.add(`${match[1]}  <- ${file}`)
  }
}

console.log([...missing].join('\n') || 'No missing literal keys')
