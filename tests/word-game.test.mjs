import assert from 'node:assert/strict'
import test from 'node:test'
import { shuffleWordDeck, WORDS } from '../src/features/wordGame/wordDeck.js'

test('each word cycle contains all 49 unique five-letter words exactly once', () => {
  assert.equal(WORDS.length, 49)
  assert.equal(new Set(WORDS).size, 49)
  assert.ok(WORDS.every((word) => /^[A-Z]{5}$/.test(word)))
  assert.ok(WORDS.includes('TOAST') && WORDS.includes('TEARS'))
  const deck = shuffleWordDeck()
  assert.deepEqual(deck.toSorted(), WORDS.toSorted())
  assert.notEqual(shuffleWordDeck(WORDS[0], () => 0.999)[0], WORDS[0])
})
