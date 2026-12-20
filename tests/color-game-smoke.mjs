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
  async function checkSetup() {
    await button('Start').waitFor()
    assert.equal(await page.locator('.color-game-board, .word-game output').count(), 0)
    assert.equal(await button('Shuffle').count(), 0)
  }
  await checkSetup()
  assert.ok(await button('Start').isDisabled())
  for (const [width, height] of [[1024, 680], [1440, 900], [390, 844], [844, 390]]) {
    await page.setViewportSize({ width, height })
    for (const count of ITEM_COUNTS) {
      if (await tiles.count()) await button('Setup').click()
      await button(`${count} items`).click()
      await checkSetup()
      if (count === 6 && process.env.GAME_SCREENSHOT_DIR) {
        await page.screenshot({ path: `${process.env.GAME_SCREENSHOT_DIR}/color-setup-${width}.png` })
      }
      await button('Start').click()
      const previous = await colors()
      assert.equal(new Set(previous).size, count)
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
  await checkSetup()
  assert.ok(await button('Start').isDisabled())
  await button('Word').click()
  await checkSetup()
  await button('Start').click()
  const display = page.locator('.word-game output')
  const seen = []
  for (let index = 0; index < WORDS.length; index++) {
    assert.equal(await display.count(), 1)
    seen.push(await display.textContent())
    if (index === 2) {
      await button('Setup').click()
      await checkSetup()
      await button('Start').click()
    } else {
      await button('Shuffle').click()
    }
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
  await page.reload()
  await checkSetup()
  assert.deepEqual(errors, [])
  console.log('PASS: hidden setup and reveal, 2-6 colors, full word cycle across setup, desktop, phone and landscape layouts')
} finally {
  await browser.close()
  await server.close()
}
