import './GameSetup.css'

export default function GameSetup({ title, description, children, onStart, ready = true }) {
  return (
    <section className="panel game-setup" aria-labelledby="game-setup-title">
      <div className="game-setup-content">
        <div>
          <h2 id="game-setup-title">{title}</h2>
          <p>{description}</p>
        </div>
        {children}
        <button type="button" className="primary-button" disabled={!ready} onClick={onStart}>
          <svg aria-hidden="true" viewBox="0 0 20 20"><path fill="currentColor" d="M5 3v14l12-7Z" /></svg>
          Start
        </button>
      </div>
    </section>
  )
}
