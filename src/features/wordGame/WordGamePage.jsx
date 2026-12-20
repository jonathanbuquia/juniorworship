import { useState } from 'react'
import GameSetup from '../../components/GameSetup.jsx'
import ShuffleButton from '../../components/ShuffleButton.jsx'
import { shuffleWordDeck } from './wordDeck.js'
import './wordGame.css'

export default function WordGamePage() {
  const [deck, setDeck] = useState([])
  const [playing, setPlaying] = useState(false)
  const word = deck[0]

  function showNextWord() {
    setDeck(deck.length > 1 ? deck.slice(1) : shuffleWordDeck(word))
    setPlaying(true)
  }

  if (!playing) {
    return (
      <GameSetup
        title="Copy the word"
        description="Press Start to show one five-letter word."
        onStart={showNextWord}
      />
    )
  }

  return (
    <section className="panel word-game" aria-label="Copy the word">
      <output aria-live="polite" aria-atomic="true">{word}</output>
      <div className="game-actions">
        <button type="button" className="ghost-button" onClick={() => setPlaying(false)}>Setup</button>
        <ShuffleButton onClick={showNextWord} />
      </div>
    </section>
  )
}
