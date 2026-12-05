import assert from 'node:assert/strict'
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { createRequire } from 'node:module'
import { startLocalServer } from '../local-server.mjs'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const temporary = await mkdtemp(path.join(os.tmpdir(), 'aquarium-books-audio-'))
const filename = path.join(temporary, 'sunday-school.json')
await writeFile(filename, JSON.stringify({ players: [{ id: 'test', display_name: 'Test Player', role: 'player', gold: 100 }], inventory: [], attendance: { 'test:2026-12-06': true } }))
const server = await startLocalServer({ port: 0, dataDirectory: temporary })
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const page = await browser.newPage({ timezoneId: 'Asia/Taipei' })
  await page.clock.setFixedTime(new Date('2026-12-06T10:00:00+08:00'))
  await page.addInitScript(() => {
    window.__tones = []
    window.__audioContexts = []
    const RealAudioContext = window.AudioContext
    window.AudioContext = class extends RealAudioContext {
      constructor(...args) { super(...args); window.__audioContexts.push(this) }
      createOscillator() {
        const node = super.createOscillator()
        const start = node.start.bind(node)
        node.start = (...args) => { window.__tones.push(node.frequency.value); return start(...args) }
        return node
      }
    }
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(`${server.url}/books`)
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await page.locator('.books-timer.done').waitFor({ timeout: 15000 })
  assert.equal(await page.locator('.books-timer strong').textContent(), '0')
  assert.deepEqual(await page.evaluate(() => window.__tones), [...Array(9).fill(1000), 660, 880, 1100])
  const award = page.getByRole('button', { name: '+100', exact: true })
  await page.route('**/api/adjust-player-gold', (route) => route.fulfill({ status: 500, json: { error: 'Test failed save' } }))
  await award.click()
  await page.getByText('Test failed save', { exact: true }).waitFor()
  assert.ok(await award.isEnabled(), 'Failed awards remain available for retry')
  await page.unroute('**/api/adjust-player-gold')
  await award.evaluate((button) => { button.click(); button.click() })
  await award.waitFor({ state: 'detached' })
  assert.equal(await page.getByRole('button', { name: 'Awarded', exact: true }).count(), 0)
  assert.equal(JSON.parse(await readFile(filename, 'utf8')).players[0].gold, 200)
  await page.getByRole('button', { name: /Next/ }).click()
  await page.waitForFunction(() => window.__tones.length > 12)
  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  const stoppedCount = await page.evaluate(() => window.__tones.length)
  await page.waitForTimeout(1500)
  assert.equal(await page.evaluate(() => window.__tones.length), stoppedCount, 'Stopped timers are silent')
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await page.locator('.books-timer.done').waitFor({ timeout: 15000 })
  assert.ok(await award.isVisible(), 'A fresh round restores the award button')
  // Client navigation unmounts BooksPage and releases its audio device.
  await page.getByRole('button', { name: 'Home', exact: true }).click()
  await page.waitForFunction(() => window.__audioContexts.every((context) => context.state === 'closed'))
  assert.deepEqual(errors, [])
  console.log('PASS: nine second ticks plus finish chime, Stop cleanup, failed-award retry, success hides button, no double award, next round resets, navigation closes audio')
} finally {
  await browser.close()
  await server.close()
  assert.ok(path.resolve(temporary).startsWith(path.resolve(os.tmpdir()) + path.sep))
  await rm(temporary, { recursive: true, force: true })
}
