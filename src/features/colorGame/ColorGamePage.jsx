import { useState } from 'react'
import GameSetup from '../../components/GameSetup.jsx'
import ShuffleButton from '../../components/ShuffleButton.jsx'
import { ITEM_COUNTS, shuffleColors } from './colorSequence.js'
import './colorGame.css'

export default function ColorGamePage() {
  const [itemCount, setItemCount] = useState(null)
  const [sequence, setSequence] = useState([])

  if (!sequence.length) {
    return (
      <GameSetup
        title="Copy the colors"
        description="Choose how many colors to show."
        ready={itemCount !== null}
        onStart={() => setSequence(shuffleColors(itemCount, []))}
      >
        <div role="group" aria-label="Number of items" className="color-game-count">
          {ITEM_COUNTS.map((count) => (
            <button
              key={count}
              type="button"
              aria-label={`${count} items`}
              aria-pressed={count === itemCount}
              onClick={() => setItemCount(count)}
            >
              {count}
            </button>
          ))}
        </div>
      </GameSetup>
    )
  }

  return (
    <section className="panel color-game" aria-labelledby="color-game-title">
      <header className="color-game-header">
        <h2 id="color-game-title">Copy the colors</h2>
        <div className="game-actions">
          <button type="button" className="ghost-button" onClick={() => setSequence([])}>Setup</button>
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
