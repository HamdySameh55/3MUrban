const puppeteer = require('puppeteer-core')

const BASE = 'http://localhost:5173'
const routes = [
  '/',
  '/shop',
  '/shop?category=women',
  '/product/sculpted-wool-blazer',
  '/categories',
  '/categories/women',
  '/cart',
  '/checkout',
  '/auth/login',
  '/auth/register',
  '/auth/forgot-password',
  '/account',
  '/info/about',
  '/info/size-guide',
  '/admin',
  '/admin/products',
  '/admin/products/new',
  '/admin/products/p-001/edit',
  '/admin/categories',
  '/admin/orders',
  '/admin/orders/ORD-1053',
  '/admin/customers',
  '/admin/analytics',
  '/this-route-does-not-exist',
]

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function waitForServer(url) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      const response = await fetch(url)
      if (response.ok) return
    } catch {
      // Server not ready yet.
    }
    await sleep(500)
  }
  throw new Error('Dev server did not start')
}

;(async () => {
  await waitForServer(BASE)
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  })

  let failures = 0
  for (const route of routes) {
    const page = await browser.newPage()
    await page.setViewport({ width: 1440, height: 1000 })
    const errors = []
    page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(`console: ${message.text()}`)
    })

    try {
      await page.goto(BASE + route, { waitUntil: 'networkidle2', timeout: 30000 })
      await sleep(700)
      const info = await page.evaluate(() => ({
        textLength: document.body.innerText.trim().length,
        title: document.title,
        dir: document.documentElement.dir,
      }))
      const relevant = errors.filter(
        (error) =>
          !error.includes('favicon') &&
          !error.includes('Download the React DevTools') &&
          !error.includes('net::ERR_ABORTED'),
      )
      const status = relevant.length === 0 && info.textLength > 60 ? 'OK' : 'FAIL'
      if (status === 'FAIL') failures += 1
      console.log(
        `${status} ${route} | text=${info.textLength} dir=${info.dir} title="${info.title}"${
          relevant.length ? `\n    ${relevant.join('\n    ')}` : ''
        }`,
      )
    } catch (error) {
      failures += 1
      console.log(`FAIL ${route} | ${error.message}`)
    } finally {
      await page.close()
    }
  }

  await browser.close()
  console.log(`\n${failures === 0 ? 'All routes rendered without errors.' : `${failures} route(s) failed.`}`)
  process.exitCode = failures === 0 ? 0 : 1
})()
