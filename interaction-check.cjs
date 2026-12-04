const puppeteer = require('puppeteer-core')

const BASE = 'http://localhost:5173'
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
let failures = 0

function check(name, condition, detail = '') {
  if (condition) {
    console.log(`OK   ${name}`)
  } else {
    failures += 1
    console.log(`FAIL ${name}${detail ? ` | ${detail}` : ''}`)
  }
}

async function clickText(page, text, selector = 'button, a') {
  const clicked = await page.evaluate(
    (label, query) => {
      const nodes = [...document.querySelectorAll(query)]
      const match = nodes.find((node) => node.textContent?.trim().toLowerCase().includes(label.toLowerCase()))
      if (!match) return false
      match.click()
      return true
    },
    text,
    selector,
  )
  if (!clicked) throw new Error(`Could not find clickable "${text}"`)
}

;(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  })
  const context = await browser.createBrowserContext()
  const page = await context.newPage()
  await page.setViewport({ width: 1440, height: 1000 })

  const errors = []
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`)
  })

  // 1. Product page: wishlist, options and add to cart.
  await page.goto(`${BASE}/product/sculpted-wool-blazer`, { waitUntil: 'networkidle2' })
  await sleep(600)

  await page.click('button[aria-label="Add to wishlist"]')
  await sleep(300)
  let wishlist = await page.evaluate(() => JSON.parse(localStorage.getItem('3murban-wishlist') || '[]'))
  check('Wishlist toggled', wishlist.includes('p-001'), JSON.stringify(wishlist))

  await page.click('button[title="Camel"]')
  const sizeClicked = await page.evaluate(() => {
    const button = [...document.querySelectorAll('button')].find(
      (node) => node.textContent.trim() === 'M' && node.className.includes('min-w-'),
    )
    if (!button) return false
    button.click()
    return true
  })
  check('Size selected', sizeClicked)

  await clickText(page, 'Add to bag')
  await sleep(500)
  let cart = await page.evaluate(() => JSON.parse(localStorage.getItem('3murban-cart') || '[]'))
  check('Cart has item', cart.length === 1 && cart[0].productId === 'p-001', JSON.stringify(cart))

  // 2. Cart page quantity update.
  await page.goto(`${BASE}/cart`, { waitUntil: 'networkidle2' })
  await sleep(500)
  await page.click('button[aria-label="Increase quantity"]')
  await sleep(300)
  cart = await page.evaluate(() => JSON.parse(localStorage.getItem('3murban-cart') || '[]'))
  check('Cart quantity increased', cart[0]?.quantity === 2, JSON.stringify(cart))

  // 3. Checkout and order placement (guest checkout).
  await clickText(page, 'Proceed to checkout')
  await page.waitForFunction(() => location.pathname === '/checkout')
  await sleep(400)

  await page.type('#checkout-firstName', 'Layla')
  await page.type('#checkout-lastName', 'Hassan')
  await page.type('#checkout-email', 'layla@example.com')
  await page.type('#checkout-phone', '+971 50 555 1212')
  await page.type('#checkout-address', '12 Al Wasl Road')
  await page.type('#checkout-city', 'Dubai')
  await page.type('#checkout-postalCode', '00000')
  await page.type('#checkout-cardNumber', '4111111111111111')
  await page.type('#checkout-cardName', 'Layla Hassan')
  await page.type('#checkout-expiry', '1230')
  await page.type('#checkout-cvc', '123')
  await page.click('#checkout-terms')
  await clickText(page, 'Place order')
  await page.waitForFunction(() => location.pathname.startsWith('/checkout/success/'), { timeout: 15000 })
  await sleep(600)
  const successText = await page.evaluate(() => document.body.innerText)
  check(
    'Order confirmation rendered',
    successText.includes('layla@example.com') || successText.includes('Thank you'),
    successText.slice(0, 120),
  )
  const orders = await page.evaluate(() => JSON.parse(localStorage.getItem('3murban-orders-v1') || '[]'))
  check('Order persisted', orders[0]?.customerEmail === 'layla@example.com', JSON.stringify(orders[0]?.id))
  const cartAfter = await page.evaluate(() => JSON.parse(localStorage.getItem('3murban-cart') || '[]'))
  check('Cart cleared after order', cartAfter.length === 0)

  // 4. Login with demo credentials.
  await page.goto(`${BASE}/auth/login`, { waitUntil: 'networkidle2' })
  await sleep(400)
  await clickText(page, 'Use demo account')
  await page.click('form button[type="submit"]')
  await page.waitForFunction(() => location.pathname === '/account', { timeout: 15000 })
  await sleep(700)
  const accountText = await page.evaluate(() => document.body.innerText)
  check('Login redirects to account', accountText.includes('Sara'), accountText.slice(0, 120))
  const session = await page.evaluate(() => JSON.parse(localStorage.getItem('3murban-session') || 'null'))
  check('Session persisted', session?.email === 'sara@example.com', JSON.stringify(session?.email))

  // 5. Account order details for the signed-in customer.
  await page.goto(`${BASE}/account/orders`, { waitUntil: 'networkidle2' })
  await sleep(600)
  const accountOrdersText = await page.evaluate(() => document.body.innerText)
  check('Account orders render', accountOrdersText.includes('ORD-'), accountOrdersText.slice(0, 120))

  // 6. Language switching to Arabic / RTL.
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle2' })
  await sleep(500)
  await clickText(page, 'ع', 'button')
  await sleep(700)
  const dir = await page.evaluate(() => document.documentElement.dir)
  const arabicText = await page.evaluate(() => document.body.innerText)
  const storedLanguage = await page.evaluate(() => localStorage.getItem('3murban-language'))
  check('RTL applied after switching to Arabic', dir === 'rtl', dir)
  check('Arabic copy rendered', /[\u0600-\u06FF]/.test(arabicText), arabicText.slice(0, 80))
  check('Language persisted', storedLanguage === 'ar', storedLanguage)
  await clickText(page, 'EN', 'button')
  await sleep(500)

  // 7. Shop search filtering.
  await page.goto(`${BASE}/shop`, { waitUntil: 'networkidle2' })
  await sleep(500)
  await page.type('input[type="search"]', 'blazer')
  await sleep(500)
  const shopText = await page.evaluate(() => document.body.innerText)
  check('Search filters products', shopText.includes('Sculpted Wool Blazer'), shopText.slice(0, 120))

  // 8. Admin product creation.
  await page.goto(`${BASE}/admin/products/new`, { waitUntil: 'networkidle2' })
  await sleep(800)
  await page.type('#product-name-en', 'Test Linen Shirt')
  await page.type('#product-name-ar', 'قميص كتان تجريبي')
  await page.type('#product-description-en', 'A lightweight linen shirt created during an automated check.')
  await page.type('#product-price', '120')
  await page.type('#product-stock', '20')
  await clickText(page, 'Create product')
  await page.waitForFunction(() => location.pathname === '/admin/products', { timeout: 15000 })
  await sleep(700)
  const productsText = await page.evaluate(() => document.body.innerText)
  check('Admin product created', productsText.includes('Test Linen Shirt'), productsText.slice(0, 160))

  // 9. Admin order status update.
  await page.goto(`${BASE}/admin/orders/ORD-1053`, { waitUntil: 'networkidle2' })
  await sleep(700)
  await page.select('select', 'processing')
  await clickText(page, 'Update status')
  await sleep(1000)
  const storedOrder = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('3murban-orders-v1') || '[]').find((order) => order.id === 'ORD-1053'),
  )
  check('Admin order status updated', storedOrder?.status === 'processing', storedOrder?.status)

  // 10. Admin customers detail dialog.
  await page.goto(`${BASE}/admin/customers`, { waitUntil: 'networkidle2' })
  await sleep(600)
  await clickText(page, 'Details')
  await sleep(400)
  const modalText = await page.evaluate(() => document.body.innerText)
  check('Customer dialog opens', modalText.includes('Total spent') || modalText.includes('Customer since'))

  const relevantErrors = errors.filter(
    (error) =>
      !error.includes('favicon') &&
      !error.includes('Download the React DevTools') &&
      !error.includes('net::ERR_ABORTED'),
  )
  check('No browser console errors', relevantErrors.length === 0, relevantErrors.join(' | '))

  await browser.close()
  console.log(`\n${failures === 0 ? 'All interaction checks passed.' : `${failures} interaction check(s) failed.`}`)
  process.exitCode = failures === 0 ? 0 : 1
})()
