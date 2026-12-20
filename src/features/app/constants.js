export const ADMIN_PATH = '/admin'
export const ATTENDANCE_PATH = '/attendance'
export const BOOKS_PATH = '/books'
export const GAME_PATH = '/game'
export const WORD_PATH = '/word'
export const MEMORY_PATH = '/memory-verse'
export const PROFILES_PATH = '/profiles'
export const PROGRAM_PATH = '/program'
export const QUIZ_PATH = '/quiz'
export const SHOP_PATH = '/shop'

export const ADMIN_SECTIONS = {
  createPlayer: 'create-player',
  manageGold: 'manage-gold',
  hidePlayers: 'hide-players',
  deletePlayer: 'delete-player',
}

export const QUICK_GOLD_ACTIONS = [25, 50, 100, -25, -50, -100]
export const QUIZ_QUESTION_COUNT = 5
export const GOLD_PER_QUIZ_POINT = 20
export const MEMORY_VERSE_GOLD_REWARD = 100
export const MEMORY_VERSE_QUIZ_POINTS = 5
export const MEMORY_VERSE_STORAGE_KEY = 'memory-verse-helper'
export const QUIZ_STORAGE_KEY = 'quiz-helper'
export const ATTENDANCE_STORAGE_KEY = 'attendance-records:v1'
export const ATTENDANCE_START_DATE = '2026-09-06'
export const ATTENDANCE_WEEK_COUNT = 16
export const ATTENDANCE_GOLD_REWARD = 50
export const ATTENDANCE_MONTHLY_BONUS = 150
export const ATTENDANCE_MONTHLY_BONUS_START_MONTH = '2026-05'
export const MOON_JELLY_ATTENDANCE_BONUS = 300
export const MOON_JELLY_ATTENDANCE_CLAIMS_STORAGE_KEY = 'moon-jelly-attendance-bonus:v1'
export const BOOKS_GAME_GOLD_REWARD = 100
export const BOOKS_GAME_SECONDS = 10
export const SHOP_NOTICE_DURATION = 3200

export const RAIL_TRANSITION = {
  type: 'spring',
  stiffness: 280,
  damping: 28,
}

export const POPOVER_TRANSITION = {
  duration: 0.2,
  ease: 'easeOut',
}
