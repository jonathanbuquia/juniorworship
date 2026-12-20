import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { startLocalServer } from '../local-server.mjs'
import { ITEM_COUNTS } from '../src/features/colorGame/colorSequence.js'
import { WORDS } from '../src/features/wordGame/wordDeck.js'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const server = await startLocalServer({ port: 0 })
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 680 } })
  await page.route('**/api/**', (route) => route.fulfill({ json: { players: [], hasAdmin: true } }))
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(server.url)
  const button = (name) => page.getByRole('button', { name, exact: true })
  await button('Game').click()
  const tiles = page.locator('.color-game-board li')
  const colors = () => tiles.evaluateAll((items) => items.map((tile) => getComputedStyle(tile).backgroundColor))
  assert.equal(await tiles.count(), 6)
  for (const [width, height] of [[1024, 680], [1440, 900], [390, 844], [844, 390]]) {
    await page.setViewportSize({ width, height })
    for (const count of ITEM_COUNTS) {
      await button(`${count} items`).click()
      const previous = await colors()
      await button('Shuffle').click()
      const next = await colors()
      assert.equal(next.length, count)
      assert.equal(new Set(next).size, count)
      assert.notDeepEqual(next, previous)
      const fits = await tiles.evaluateAll((items) => items.every((tile) => {
        const rect = tile.getBoundingClientRect()
        return rect.left >= 0 && rect.top >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight && rect.height > 40
      }))
      assert.ok(fits, `${count} colors should fit at ${width}x${height}`)
    }
    if (process.env.GAME_SCREENSHOT_DIR) await page.screenshot({ path: `${process.env.GAME_SCREENSHOT_DIR}/game-${width}.png` })
  }
  await page.setViewportSize({ width: 1024, height: 680 })
  const players = await button('PLAYERS').boundingBox()
  assert.ok(players.y + players.height <= 680)
  await button('Collapse sidebar').click()
  await button('Home').click()
  await button('Game').click()
  assert.equal(await tiles.count(), 6)
  await button('Word').click()
  const display = page.locator('.word-game output')
  const seen = []
  for (let index = 0; index < WORDS.length; index++) {
    assert.equal(await display.count(), 1)
    seen.push(await display.textContent())
    await button('Shuffle').click()
  }
  assert.deepEqual(seen.toSorted(), WORDS.toSorted())
  assert.notEqual(await display.textContent(), seen.at(-1))
  await button('Expand sidebar').click()
  for (const [width, height] of [[1024, 680], [390, 844], [844, 390]]) {
    await page.setViewportSize({ width, height })
    const word = await display.boundingBox()
    const shuffle = await button('Shuffle').boundingBox()
    assert.ok(word.x >= 0 && word.x + word.width <= width && word.y >= 0)
    assert.ok(word.y + word.height <= shuffle.y && shuffle.y + shuffle.height <= height)
    if (process.env.GAME_SCREENSHOT_DIR) await page.screenshot({ path: `${process.env.GAME_SCREENSHOT_DIR}/word-${width}.png` })
  }
  assert.deepEqual(errors, [])
  console.log('PASS: Game and Word navigation, 2-6 colors, full word cycle, desktop, phone and landscape layouts')
} finally {
  await browser.close()
  await server.close()
}
