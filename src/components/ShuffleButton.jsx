import './ShuffleButton.css'

export default function ShuffleButton({ onClick }) {
  return (
    <button type="button" className="primary-button shuffle-button" onClick={onClick}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2c2 0 3.5-1.5 5-3.5M14 9c1.2-1.8 2.5-3 4-3h3m-3-3 3 3-3 3" />
      </svg>
      Shuffle
    </button>
  )
}
