import { useState } from 'react'
import ShuffleButton from '../../components/ShuffleButton.jsx'
import { shuffleWordDeck } from './wordDeck.js'
import './wordGame.css'

export default function WordGamePage() {
  const [deck, setDeck] = useState(() => shuffleWordDeck())
  const word = deck[0]

  function showNextWord() {
    setDeck(deck.length > 1 ? deck.slice(1) : shuffleWordDeck(word))
  }

  return (
    <section className="panel word-game" aria-label="Copy the word">
      <output aria-live="polite" aria-atomic="true">{word}</output>
      <ShuffleButton onClick={showNextWord} />
    </section>
  )
}
