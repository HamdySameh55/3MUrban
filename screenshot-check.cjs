const puppeteer = require('puppeteer-core')

const BASE = 'http://localhost:5173'
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

;(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  })
  const page = await browser.newPage()
  await page.setViewport({ width: 1440, height: 1100, deviceScaleFactor: 1 })

  const shots = [
    ['/', 'home'],
    ['/shop', 'shop'],
    ['/product/sculpted-wool-blazer', 'product'],
    ['/admin', 'admin-dashboard'],
    ['/admin/analytics', 'admin-analytics'],
    ['/cart', 'cart'],
  ]

  for (const [route, name] of shots) {
    await page.goto(BASE + route, { waitUntil: 'networkidle2' })
    await sleep(900)
    await page.screenshot({ path: `shots/${name}.png`, fullPage: false })
  }

  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 })
  await page.goto(BASE + '/', { waitUntil: 'networkidle2' })
  await sleep(900)
  await page.screenshot({ path: 'shots/home-mobile.png', fullPage: false })

  await page.goto(BASE + '/', { waitUntil: 'networkidle2' })
  await sleep(500)
  await page.evaluate(() => {
    const button = [...document.querySelectorAll('button')].find((node) => node.textContent.trim() === 'ع')
    button?.click()
  })
  await sleep(900)
  await page.setViewport({ width: 1440, height: 1100, deviceScaleFactor: 1 })
  await page.screenshot({ path: 'shots/home-arabic.png', fullPage: false })

  await browser.close()
  console.log('Screenshots saved to shots/')
})()
