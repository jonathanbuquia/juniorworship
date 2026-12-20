import { useState } from 'react'
import ShuffleButton from '../../components/ShuffleButton.jsx'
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
          <ShuffleButton onClick={() => setSequence(shuffleColors(sequence.length, sequence))} />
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
