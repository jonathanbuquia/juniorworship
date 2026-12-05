import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { BOOKS_GAME_GOLD_REWARD, BOOKS_GAME_SECONDS } from '../../app/constants.js'
import { useAttendance } from '../../attendance/hooks/useAttendance.js'
import { useBooksTimerAudio } from '../hooks/useBooksTimerAudio.js'
import { TESTAMENTS, TESTAMENT_CATEGORIES_BY_ID, getBookCategoryId } from '../bibleBooks.js'
import {
  createBooksRound,
  getBooksGameAttendanceDate,
  getBooksQuestionIds,
  getPresentPlayersForDate,
} from '../booksGameUtils.js'

const MotionDiv = motion.div

export default function BooksPage({ awardMessage, awardPendingPlayerId, onAwardPlayer, players }) {
  const { attendance, refreshAttendance } = useAttendance()
  const [selectedTestamentId, setSelectedTestamentId] = useState(TESTAMENTS[0].id)
  const [bookView, setBookView] = useState('list')
  const [round, setRound] = useState(null)
  const [secondsLeft, setSecondsLeft] = useState(BOOKS_GAME_SECONDS)
  const [timerDone, setTimerDone] = useState(false)
  const [awardedRoundId, setAwardedRoundId] = useState('')
  const [usedPlayerIds, setUsedPlayerIds] = useState([])
  const [usedQuestionIds, setUsedQuestionIds] = useState([])
  const [gameMessage, setGameMessage] = useState('')
  const [songOpen, setSongOpen] = useState(false)
  const timerAudio = useBooksTimerAudio()
  const awardInFlight = useRef(false)

  const selectedTestament = TESTAMENTS.find((testament) => testament.id === selectedTestamentId) ?? TESTAMENTS[0]
  const selectedCategories = TESTAMENT_CATEGORIES_BY_ID[selectedTestament.id] ?? []
  const showBookFilters = selectedTestament.id !== 'mixed' && selectedCategories.length > 0 && !round && !songOpen
  const roundCategoryId = round ? getBookCategoryId(round.answer, selectedTestament.id) : ''
  const questionCount = getBooksQuestionIds(selectedTestament.books).length
  const attendanceDate = useMemo(() => getBooksGameAttendanceDate(), [])
  const presentPlayers = useMemo(
    () => getPresentPlayersForDate(players, attendance, attendanceDate?.id),
    [attendance, attendanceDate?.id, players],
  )
  const presentPlayerIds = useMemo(() => new Set(presentPlayers.map((player) => player.id)), [presentPlayers])
  const effectiveUsedPlayerIds = useMemo(
    () => usedPlayerIds.filter((playerId) => presentPlayerIds.has(playerId)),
    [presentPlayerIds, usedPlayerIds],
  )
  const availablePlayers = useMemo(
    () => presentPlayers.filter((player) => !effectiveUsedPlayerIds.includes(player.id)),
    [effectiveUsedPlayerIds, presentPlayers],
  )
  const canAwardRound = round && timerDone && awardedRoundId !== round.id
  const turnsLeft = round ? availablePlayers.length : availablePlayers.length || presentPlayers.length

  useEffect(() => {
    if (!round) {
      return undefined
    }

    let remaining = BOOKS_GAME_SECONDS
    const timerId = window.setInterval(() => {
      remaining -= 1
      setSecondsLeft(remaining)
      if (remaining === 0) {
        window.clearInterval(timerId)
        setTimerDone(true)
        timerAudio.finish()
      } else {
        timerAudio.tick()
      }
    }, 1000)

    return () => { window.clearInterval(timerId); timerAudio.stop() }
  }, [round, timerAudio])

  const handleTestamentChange = (testamentId) => {
    setSelectedTestamentId(testamentId)
    setRound(null)
    setSecondsLeft(BOOKS_GAME_SECONDS)
    setTimerDone(false)
    setAwardedRoundId('')
    setUsedPlayerIds([])
    setUsedQuestionIds([])
    setGameMessage('')
    setSongOpen(false)
  }

  const handleStartRound = async () => {
    void timerAudio.unlock()
    setGameMessage('')
    setSongOpen(false)
    const latestAttendance = await refreshAttendance({ mergeLocal: false })
    const latestAttendanceDate = getBooksGameAttendanceDate()
    const latestPresentPlayers = getPresentPlayersForDate(players, latestAttendance, latestAttendanceDate?.id)
    const latestPresentPlayerIds = new Set(latestPresentPlayers.map((player) => player.id))
    const latestUsedPlayerIds = effectiveUsedPlayerIds.filter((playerId) => latestPresentPlayerIds.has(playerId))
    const latestAvailablePlayers = latestPresentPlayers.filter((player) => !latestUsedPlayerIds.includes(player.id))
    const roundPlayers = latestAvailablePlayers.length ? latestAvailablePlayers : latestPresentPlayers
    const availableQuestionCount = getBooksQuestionIds(selectedTestament.books).filter(
      (questionId) => !usedQuestionIds.includes(questionId),
    ).length
    const effectiveUsedQuestionIds = availableQuestionCount ? usedQuestionIds : []
    const nextRound = createBooksRound(selectedTestament.books, roundPlayers, effectiveUsedQuestionIds)

    if (!nextRound) {
      setGameMessage(
        latestPresentPlayers.length
          ? 'All missing-book questions were used. Press Start again to begin a fresh question set.'
          : 'Mark students present in Attendance first.',
      )
      return
    }

    setUsedPlayerIds(
      latestAvailablePlayers.length ? [...latestUsedPlayerIds, nextRound.player.id] : [nextRound.player.id],
    )
    setRound(nextRound)
    setSecondsLeft(BOOKS_GAME_SECONDS)
    setTimerDone(false)
    setAwardedRoundId('')
    setUsedQuestionIds([...effectiveUsedQuestionIds, nextRound.questionId])
    if (!availableQuestionCount && usedQuestionIds.length) {
      setGameMessage('Question set restarted. No repeats until this new set is used.')
    }
  }

  const handleStopRound = () => {
    if (round) {
      setUsedPlayerIds((current) => current.filter((playerId) => playerId !== round.player.id))
    }

    setRound(null)
    setSecondsLeft(BOOKS_GAME_SECONDS)
    setTimerDone(false)
    setAwardedRoundId('')
    setGameMessage('')
  }

  const handleToggleSong = () => {
    setSongOpen((current) => !current)
    setRound(null)
    setSecondsLeft(BOOKS_GAME_SECONDS)
    setTimerDone(false)
    setAwardedRoundId('')
    setGameMessage('')
  }

  const handleAwardGold = async () => {
    if (!canAwardRound || awardInFlight.current || awardPendingPlayerId) {
      return
    }

    awardInFlight.current = true
    try {
      const awarded = await onAwardPlayer(round.player.id)
      if (awarded) setAwardedRoundId(round.id)
    } finally { awardInFlight.current = false }
  }

  return (
    <section className="panel books-page-shell">
      <div className="books-topbar">
        <div>
          <div className="eyebrow">Books</div>
          <h2>Books of the Bible</h2>
        </div>

        <div className="books-testament-toggle" aria-label="Choose testament">
          {round ? (
            <button className="books-stop-button" onClick={handleStopRound} type="button">
              Stop
            </button>
          ) : null}
          {TESTAMENTS.map((testament) => (
            <Fragment key={testament.id}>
              <button
                className={selectedTestament.id === testament.id ? 'active' : ''}
                onClick={() => handleTestamentChange(testament.id)}
                type="button"
              >
                {testament.label}
              </button>
            </Fragment>
          ))}
          {showBookFilters ? (
            <label className="books-view-select">
              <span>View</span>
              <select onChange={(event) => setBookView(event.target.value)} value={bookView}>
                <option value="list">By List</option>
                <option value="category">By Category</option>
              </select>
            </label>
          ) : null}
          {!round ? (
            <button
              className="primary-button books-top-start-button"
              disabled={!players.length}
              onClick={handleStartRound}
              type="button"
            >
              Start
            </button>
          ) : null}
          {!round ? (
            <button
              className={`ghost-button books-song-button ${songOpen ? 'active' : ''}`}
              onClick={handleToggleSong}
              type="button"
            >
              {songOpen ? 'Book List' : 'Song'}
            </button>
          ) : null}
        </div>
      </div>

      <div className={`books-game-board ${round ? '' : 'list-mode'} ${songOpen ? 'song-mode' : ''}`}>
        <div className="books-list-panel">
          {songOpen ? (
            <div className="books-song-panel">
              <video className="books-song-video" controls preload="metadata" src="/media/books-of-the-bible">
                Your app could not play this video.
              </video>
            </div>
          ) : (
            <>
              <div className="books-list-heading">
                <strong>{selectedTestament.label}</strong>
                <span>
                  {selectedTestament.books.length} books · {questionCount} questions
                </span>
              </div>

              {gameMessage ? <p className="books-empty-note">{gameMessage}</p> : null}

              {round ? (
            <div className="books-round-focus">
              {round.books.map((book, offset) => {
                const isMissing = offset === round.blankOffset
                const bookNumber = round.windowStartIndex + offset + 1

                return (
                  <div
                    className={`books-round-card ${isMissing ? 'missing' : 'clue'} ${
                      isMissing && roundCategoryId ? `category-${roundCategoryId}` : ''
                    }`}
                    key={`${round.id}-${book}`}
                  >
                    <span>{bookNumber}</span>
                    <strong>{isMissing ? <span className="books-blank-line" aria-label="Missing book" /> : book}</strong>
                  </div>
                )
              })}
            </div>
              ) : selectedCategories.length && bookView === 'category' ? (
            <div className="books-category-list">
              {selectedCategories.map((category) => (
                <section className={`books-category-card ${category.id}`} key={category.id}>
                  <strong>{category.label}</strong>
                  <ol>
                    {category.books.map((book) => (
                      <li className={`category-${category.id}`} key={book}>
                        {book}
                      </li>
                    ))}
                  </ol>
                </section>
              ))}
            </div>
              ) : (
            <ol className="books-list">
              {selectedTestament.books.map((book, index) => {
                const categoryId = getBookCategoryId(book, selectedTestament.id)
                const isBlank = round?.blankIndex === index

                return (
                  <li className={`${isBlank ? 'blank' : ''} ${categoryId ? `category-${categoryId}` : ''}`} key={book}>
                    <span>{index + 1}</span>
                    <strong>{isBlank ? '____________' : book}</strong>
                  </li>
                )
              })}
            </ol>
              )}
            </>
          )}
        </div>

        {round ? (
          <aside className="books-side-panel">
            <div className="books-player-card active">
              <span>Answering</span>
              <strong>{round.player.display_name}</strong>
              <small>
                {turnsLeft} turn{turnsLeft === 1 ? '' : 's'} left
              </small>
            </div>

            <MotionDiv
              animate={{ scale: timerDone ? 1.04 : 1 }}
              className={`books-timer ${timerDone ? 'done' : ''}`}
              transition={{ type: 'spring', stiffness: 240, damping: 16 }}
            >
              <span>Timer</span>
              <strong>{secondsLeft}</strong>
            </MotionDiv>

            <div className="books-actions">
              {!timerDone ? <p className="books-answer-hint">Identify the missing book.</p> : null}

              {timerDone ? (
              <>
                <div className="books-answer-card">
                  <span>Answer</span>
                  <strong>{round.answer}</strong>
                </div>
                {canAwardRound ? <button
                  className="primary-button books-award-button"
                  disabled={!canAwardRound || awardPendingPlayerId === round.player.id}
                  onClick={handleAwardGold}
                  type="button"
                >
                  {awardPendingPlayerId === round.player.id ? 'Adding...' : `+${BOOKS_GAME_GOLD_REWARD}`}
                </button> : null}
                <button
                  className="ghost-button books-next-button"
                  disabled={!players.length}
                  onClick={handleStartRound}
                  type="button"
                >
                  Next
                  <span aria-hidden="true">&gt;</span>
                </button>
              </>
            ) : null}

            {!presentPlayers.length ? (
              <p className="books-empty-note">Mark students present in Attendance first.</p>
            ) : null}

            {awardMessage.text ? <p className={`status-line ${awardMessage.type}`}>{awardMessage.text}</p> : null}
            </div>
          </aside>
        ) : null}
      </div>
    </section>
  )
}
