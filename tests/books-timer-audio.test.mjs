import assert from 'node:assert/strict'
import test from 'node:test'
import { createBooksTimerAudio } from '../src/features/books/timerAudio.js'

test('books timer unlocks once, uses distinct tick/chime tones, and releases audio', async () => {
  const notes = []
  let created = 0
  const context = {
    state: 'suspended', currentTime: 10, destination: {},
    async resume() { this.state = 'running' },
    async close() { this.state = 'closed' },
    createOscillator() {
      const oscillator = { frequency: {}, connect() {}, disconnect() { this.disconnected = true }, start(time) { this.startTime = time }, stop(time) { this.stopTime = time } }
      notes.push(oscillator)
      return oscillator
    },
    createGain() { return { gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, disconnect() {} } },
  }
  const audio = createBooksTimerAudio(() => { created++; return context })
  audio.tick()
  assert.equal(created, 0, 'No audio device is opened before a user starts the game')
  await audio.unlock()
  await audio.unlock()
  assert.equal(created, 1)
  audio.tick()
  audio.finish()
  assert.deepEqual(notes.map((note) => note.frequency.value), [1000, 660, 880, 1100])
  assert.deepEqual(notes.map((note) => note.startTime), [10, 10, 10.17, 10.34])
  notes[0].onended()
  audio.stop()
  assert.ok(notes.every((note) => note.disconnected))
  assert.ok(notes.slice(1).every((note) => note.stopTime === undefined), 'Stop cancels queued finishing notes')
  audio.dispose()
  assert.equal(context.state, 'closed')
  audio.tick()
  assert.equal(notes.length, 4)
})

test('unavailable audio does not prevent the books game from running', async () => {
  for (const factory of [() => null, () => { throw new Error('No audio device') }]) {
    const audio = createBooksTimerAudio(factory)
    await audio.unlock()
    audio.tick()
    audio.finish()
    audio.dispose()
  }
})
