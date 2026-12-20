import { useState } from 'react'
import { COLORS, ITEM_COUNTS, shuffleColors } from './colorSequence.js'
import './colorGame.css'

export default function ColorGamePage() {
  const [sequence, setSequence] = useState(() => COLORS.slice(0, 6))

  return (
    <section className="panel color-game" aria-labelledby="color-game-title">
      <header className="color-game-header">
        <h2 id="color-game-title">Copy the colors</h2>
        <div className="color-game-controls">
          <div role="group" aria-label="Number of items" className="color-game-count">
            {ITEM_COUNTS.map((count) => (
              <button
                key={count}
                type="button"
                aria-label={`${count} items`}
                aria-pressed={count === sequence.length}
                onClick={() => {
                  if (count !== sequence.length) setSequence(shuffleColors(count, sequence))
                }}
              >
                {count}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="primary-button color-game-shuffle"
            onClick={() => setSequence(shuffleColors(sequence.length, sequence))}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2c2 0 3.5-1.5 5-3.5M14 9c1.2-1.8 2.5-3 4-3h3m-3-3 3 3-3 3" />
            </svg>
            Shuffle
          </button>
        </div>
      </header>
      <ol className="color-game-board" data-count={sequence.length} aria-label="Color order" aria-live="polite" aria-atomic="true">
        {sequence.map((color, index) => (
          <li key={color.hex} style={{ backgroundColor: color.hex }} aria-label={`${index + 1}. ${color.name}`}>
            <span aria-hidden="true">{index + 1}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}
