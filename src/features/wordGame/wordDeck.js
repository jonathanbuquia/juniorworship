export const WORDS = [
  'ALERT', 'ALTER', 'LATER', 'STARE', 'TEARS',
  'RATES', 'STEAL', 'LEAST', 'SLATE', 'STALE',
  'TRAIL', 'TRAIN', 'DRAIN', 'STAND', 'STONE',
  'ALONE', 'LEARN', 'NOTES', 'TONER', 'STORE',
  'ROAST', 'TOAST', 'ROADS', 'LOADS', 'DEALS',
  'LIONS', 'LINES', 'TIRED', 'TRIED', 'RIDES',
  'SOLAR', 'IDEAS', 'STAIR', 'SLIDE', 'TIDES',
  'SNAIL', 'RAISE', 'NOISE', 'ARISE', 'EARNS',
  'DATES', 'DEALT', 'LEADS', 'LANDS', 'NAILS',
  'LOANS', 'ROLES', 'RENTS', 'RINSE',
]

export function shuffleWordDeck(lastWord, random = Math.random) {
  const deck = [...WORDS]
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    const swap = deck[i]
    deck[i] = deck[j]
    deck[j] = swap
  }
  if (deck[0] === lastWord) deck.push(deck.shift())
  return deck
}
