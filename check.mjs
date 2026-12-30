import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e))
  await p.addInitScript(() => {
    let now
    window.requestAnimationFrame = (cb) => {
      window.advance = (n) => {
        now ??= performance.now()
        while (n--) {
          now += 60
          cb(now)
        }
      }
    }
  })
  await p.goto('http://localhost:5173')
  const step = (n) => p.evaluate((n) => window.advance(n), n)
  await step(1)
  const client = await p.context().newCDPSession(p)
  const touch = (type, x) =>
    client.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: x ? [{ x, y: 740 }] : [],
    })
  await touch('touchStart', 195)
  await touch('touchMove', 340)
  await step(25)
  await touch('touchEnd')
  assert.equal(await p.locator('.count:not(.red)').innerText(), '36')
  await p.keyboard.press('Escape')
  assert.match(await p.locator('#panel').innerText(), /Paused/)
  await step(10)
  await p.keyboard.press('Escape')
  await step(35)
  await p.keyboard.press('ArrowLeft')
  await step(65)
  await step(140)
  assert.match(await p.locator('#panel').innerText(), /Victory/)
  await p.reload()
  await step(1)
  assert.equal(await p.locator('#level').innerText(), 'LEVEL 2')
  const click = (selector) => p.locator(selector).evaluate((b) => b.click())
  await click('#shop')
  await click('section button:first-of-type')
  await click('section button:last-of-type')
  await step(1)
  assert.equal(await p.locator('.count:not(.red)').innerText(), '13')
  await p.evaluate(() => {
    localStorage.removeItem('mobRush1')
  })
  await p.reload()
  await p.keyboard.press('ArrowLeft')
  await step(180)
  const lost = await p.locator('#panel').innerText()
  assert.match(lost, /Overrun/)
  assert.match(lost, /\d+ more runners? would have cleared wave \d/)
  assert.match(lost, /Wave \d of 3 • New best!/)
  await p
    .locator('section button')
    .first()
    .evaluate((b) => b.click())
  await step(1)
  assert.equal(await p.locator('#hint').isVisible(), true)
  // A streak shows before a run and is named when it is lost.
  await p.evaluate(() =>
    localStorage.setItem('mobRush1', '{"level":1,"streak":2,"bestWave":3}'),
  )
  await p.reload()
  await step(1)
  assert.match(
    await p.locator('#streak').innerText(),
    /2 wins in a row • next win \+20/,
  )
  await p.keyboard.press('ArrowLeft')
  await step(180)
  assert.match(
    await p.locator('#panel').innerText(),
    /Best: wave 3\s+Streak lost: 2 wins in a row/,
  )
  assert.deepEqual(errors, [])
  console.log('win, pause, save, loss and retry passed')
} finally {
  await browser.close()
}
