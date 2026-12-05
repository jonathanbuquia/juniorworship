export function createBooksTimerAudio(createContext = () => {
  const Context = globalThis.AudioContext || globalThis.webkitAudioContext
  return Context ? new Context() : null
}) {
  let context = null
  const notes = new Set()

  function stop() {
    for (const note of notes) {
      try { note.oscillator.stop() } catch { /* It may have already ended. */ }
      note.oscillator.disconnect()
      note.gain.disconnect()
    }
    notes.clear()
  }

  function tone(frequency, delay, duration, volume) {
    if (context?.state !== 'running') return
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    const start = context.currentTime + delay
    const note = { oscillator, gain }
    oscillator.type = 'sine'
    oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(volume, start + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration)
    oscillator.connect(gain)
    gain.connect(context.destination)
    notes.add(note)
    oscillator.onended = () => {
      notes.delete(note)
      oscillator.disconnect()
      gain.disconnect()
    }
    oscillator.start(start)
    oscillator.stop(start + duration + 0.01)
  }

  return {
    // Call directly from Start/Next, before fetching attendance, to unlock audio.
    async unlock() {
      try {
        if (!context || context.state === 'closed') context = createContext()
        if (context && context.state !== 'running') await context.resume()
      } catch { /* A sound-device failure must not prevent the game. */ }
    },
    tick() { tone(1000, 0, 0.045, 0.045) },
    finish() {
      tone(660, 0, 0.18, 0.09)
      tone(880, 0.17, 0.18, 0.09)
      tone(1100, 0.34, 0.35, 0.09)
    },
    stop,
    dispose() {
      stop()
      if (context && context.state !== 'closed') void context.close().catch(() => {})
      context = null
    },
  }
}
