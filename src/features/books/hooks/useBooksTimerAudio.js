import { useEffect, useState } from 'react'
import { createBooksTimerAudio } from '../timerAudio.js'

export function useBooksTimerAudio() {
  const [audio] = useState(createBooksTimerAudio)
  useEffect(() => () => audio.dispose(), [audio])
  return audio
}
