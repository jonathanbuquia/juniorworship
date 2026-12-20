import assert from 'node:assert/strict'
import test from 'node:test'
import { COLORS, ITEM_COUNTS, shuffleColors } from '../src/features/colorGame/colorSequence.js'

test('color game draws only distinct reference colors at each supported size', () => {
  const reference = ['#FFFF00', '#00B050', '#FFC000', '#0070C0', '#C55A11', '#FF0000', '#ED7D31', '#4472C4', '#FFFFFF', '#7030A0']
  assert.deepEqual(ITEM_COUNTS, [2, 3, 4, 5, 6])
  assert.deepEqual(COLORS.map((color) => color.hex), reference)
  for (const count of ITEM_COUNTS) {
    let previous = COLORS.slice(0, count)
    // A draw identical to the last round must still produce a new order.
    for (const random of [() => 0, () => 0.999, ...Array(100).fill(Math.random)]) {
      const sequence = shuffleColors(count, previous, random)
      assert.equal(sequence.length, count)
      assert.equal(new Set(sequence.map((color) => color.hex)).size, count)
      assert.ok(sequence.every((color) => reference.includes(color.hex)))
      assert.notDeepEqual(sequence, previous)
      previous = sequence
    }
  }
})
