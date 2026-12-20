export const ITEM_COUNTS = [2, 3, 4, 5, 6]

// Distinct swatches from the two classroom reference boards.
export const COLORS = [
  { name: 'Yellow', hex: '#FFFF00' },
  { name: 'Green', hex: '#00B050' },
  { name: 'Gold', hex: '#FFC000' },
  { name: 'Blue', hex: '#0070C0' },
  { name: 'Burnt orange', hex: '#C55A11' },
  { name: 'Red', hex: '#FF0000' },
  { name: 'Orange', hex: '#ED7D31' },
  { name: 'Cornflower blue', hex: '#4472C4' },
  { name: 'White', hex: '#FFFFFF' },
  { name: 'Purple', hex: '#7030A0' },
]

export function shuffleColors(count, previous, random = Math.random) {
  const pool = [...COLORS]
  const next = Array.from({ length: count }, () => {
    const index = Math.floor(random() * pool.length)
    return pool.splice(index, 1)[0]
  })
  if (next.every((color, index) => color === previous[index])) {
    next.reverse()
  }
  return next
}
