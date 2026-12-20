import { useEffect, useMemo, useRef, useState } from 'react'
import './AdminApp.css'
import AquariumScene from './components/AquariumScene'
import AdminPanel from './features/admin/components/AdminPanel.jsx'
import AttendancePage from './features/attendance/components/AttendancePage.jsx'
import { useAuthState } from './features/auth/hooks/useAuthState.js'
import {
  ADMIN_PATH,
  ADMIN_SECTIONS,
  ATTENDANCE_PATH,
  BOOKS_GAME_GOLD_REWARD,
  BOOKS_PATH,
  GAME_PATH,
  WORD_PATH,
  MEMORY_VERSE_GOLD_REWARD,
  MEMORY_VERSE_QUIZ_POINTS,
  MEMORY_PATH,
  PROFILES_PATH,
  PROGRAM_PATH,
  QUIZ_PATH,
  SHOP_NOTICE_DURATION,
  SHOP_PATH,
} from './features/app/constants.js'
import { createEmptyMessage, formatGoldChange, isAdminProfile, normalizeLoginName } from './features/app/utils.js'
import { usePathname } from './features/app/hooks/usePathname.js'
import { useAnimationVisibility } from './features/app/hooks/useAnimationVisibility.js'
import CompactNavToggle from './features/layout/components/CompactNavToggle.jsx'
import GameTopBar from './features/layout/components/GameTopBar.jsx'
import { useResponsiveNavigation } from './features/layout/hooks/useResponsiveNavigation.js'
import MemoryVersePage from './features/memory/components/MemoryVersePage.jsx'
import { useMemoryVerseState } from './features/memory/hooks/useMemoryVerseState.js'
import {
  clampMemoryFontSize,
  getCoveredWordIndexes,
  getMemoryVerseWordCount,
  getRandomUncoveredWordIndex,
  shuffleWordIndexes,
} from './features/memory/memoryUtils.js'
import BooksPage from './features/books/components/BooksPage.jsx'
import ColorGamePage from './features/colorGame/ColorGamePage.jsx'
import WordGamePage from './features/wordGame/WordGamePage.jsx'
import { usePlayerDirectory } from './features/players/hooks/usePlayerDirectory.js'
import ProfilesPage from './features/players/components/ProfilesPage.jsx'
import ProgramPage from './features/program/components/ProgramPage.jsx'
import QuizPage from './features/quiz/components/QuizPage.jsx'
import { useQuizState } from './features/quiz/hooks/useQuizState.js'
import { useRewardPlayers } from './features/attendance/hooks/useRewardPlayers.js'
import { fetchPresentRewardPlayers } from './services/api/rewardPlayersService.js'
import { buildQuizAwards, settleQuizAwards } from './features/quiz/quizRewards.js'
import {
  HERMIT_CRAB_MEMORY_BONUS,
  HERMIT_CRAB_SLUG,
  MAY_EVENT_BETTA_SLUG,
  SHOP_CATEGORIES,
} from '../shared/shopCatalog.js'
import { getQuizQuestionPoints, parseQuizDraftText } from './features/quiz/quizUtils.js'
import MaySpecialAnnouncement from './features/shop/components/MaySpecialAnnouncement.jsx'
import ShopPage from './features/shop/components/ShopPage.jsx'
import { bootstrapAdminAccount, loginAdmin } from './services/api/authService.js'
import { saveAttendanceRecord } from './services/api/attendanceService.js'
import { adjustPlayerGold, createPlayer, deletePlayer, fetchPlayerAquarium } from './services/api/playerService.js'
import { buyItemForPlayer } from './services/api/shopService.js'

const DEFAULT_PATH = '/'
const BETTA_PERFECT_QUIZ_BONUS = 100
const BETTA_QUIZ_BONUS_STORAGE_KEY = 'may-betta-perfect-quiz-bonus:v1'

function createLocalDateKey(value = new Date()) {
  const year = value.getFullYear()
  const month = String(value.getMonth() + 1).padStart(2, '0')
  const day = String(value.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function readBettaQuizBonusClaims() {
  try {
    const savedValue = window.localStorage.getItem(BETTA_QUIZ_BONUS_STORAGE_KEY)

    if (!savedValue) {
      return {}
    }

    const parsed = JSON.parse(savedValue)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function hasBettaQuizBonusClaim(playerId, dateKey = createLocalDateKey()) {
  return Boolean(readBettaQuizBonusClaims()[`${playerId}:${dateKey}:${MAY_EVENT_BETTA_SLUG}`])
}

function saveBettaQuizBonusClaim(playerId, dateKey = createLocalDateKey()) {
  const claims = readBettaQuizBonusClaims()

  window.localStorage.setItem(
    BETTA_QUIZ_BONUS_STORAGE_KEY,
    JSON.stringify({
      ...claims,
      [`${playerId}:${dateKey}:${MAY_EVENT_BETTA_SLUG}`]: true,
    }),
  )
}

export default function AdminApp() {
  useAnimationVisibility()
  const { navigate, pathname } = usePathname()
  const {
    closeCompactNav,
    isCompactNav,
    navCollapsed,
    navDrawerOpen,
    toggleNavigation,
  } = useResponsiveNavigation()
  const {
    adminStatusError,
    applySession,
    authLoading,
    hasAdmin,
    profile,
    profileError,
    profileLoading,
    session,
    setHasAdmin,
    setProfile,
    signOut,
  } = useAuthState()
  const {
    activeMemoryVerse,
    isMemoryFullscreen,
    memoryControlsOpen,
    memoryFontScale,
    memoryRewardsOpen,
    memoryVerseEditorOpen,
    memoryVerseForm,
    setActiveMemoryVerse,
    setIsMemoryFullscreen,
    setMemoryControlsOpen,
    setMemoryFontScale,
    setMemoryRewardsOpen,
    setMemoryVerseEditorOpen,
    setMemoryVerseForm,
  } = useMemoryVerseState()
  const {
    isQuizFullscreen,
    quizAwardScores,
    quizAnswersOpen,
    quizCurrentIndex,
    quizDraftText,
    quizFontScale,
    quizPreviewOpen,
    quizQuestions,
    quizRewardsOpen,
    setQuizAnswersOpen,
    setIsQuizFullscreen,
    setQuizAwardScores,
    setQuizCurrentIndex,
    setQuizDraftText,
    setQuizFontScale,
    setQuizPreviewOpen,
    setQuizQuestions,
    setQuizRewardsOpen,
  } = useQuizState()

  const accessToken = session?.access_token ?? ''
  const {
    aquariumFish,
    applyPlayerUpdate,
    applyPlayerUpdates,
    loadPlayers,
    loadPublicPlayers,
    loadViewedPlayerAquarium,
    players,
    playersLoading,
    playersMessage,
    publicPlayers,
    resetPlayerDirectory,
    selectedPlayer,
    selectedPlayerId,
    setSelectedPlayerId,
    setShopPlayerId,
    setViewedPlayerId,
    shopPlayer,
    shopPlayerId,
    viewedPlayer,
    viewedPlayerId,
  } = usePlayerDirectory({
    accessToken,
    profile,
  })

  const [authPending, setAuthPending] = useState(false)
  const [returnToProgram, setReturnToProgram] = useState(false)
  const [createPlayerPending, setCreatePlayerPending] = useState(false)
  const [goldPending, setGoldPending] = useState(false)
  const [deletePending, setDeletePending] = useState(false)
  const [adminSection, setAdminSection] = useState(ADMIN_SECTIONS.createPlayer)
  const [shopCategory, setShopCategory] = useState(() => SHOP_CATEGORIES[0]?.id ?? 'fish')
  const [shopPlayerInventory, setShopPlayerInventory] = useState([])
  const [shopPendingSlug, setShopPendingSlug] = useState('')
  const [shopNotice, setShopNotice] = useState(createEmptyMessage)
  const [authMenuOpen, setAuthMenuOpen] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const [loginMessage, setLoginMessage] = useState(createEmptyMessage)
  const [setupMessage, setSetupMessage] = useState(createEmptyMessage)
  const [createPlayerResult, setCreatePlayerResult] = useState(createEmptyMessage)
  const [memoryVerseResult, setMemoryVerseResult] = useState(createEmptyMessage)
  const [goldResult, setGoldResult] = useState(createEmptyMessage)
  const [deleteResult, setDeleteResult] = useState(createEmptyMessage)
  const [verseAwardResult, setVerseAwardResult] = useState(createEmptyMessage)
  const [booksAwardResult, setBooksAwardResult] = useState(createEmptyMessage)
  const [quizAwardResult, setQuizAwardResult] = useState(createEmptyMessage)
  const [quizDraftResult, setQuizDraftResult] = useState(createEmptyMessage)
  const [awardPendingPlayerId, setAwardPendingPlayerId] = useState('')
  const [booksAwardPendingPlayerId, setBooksAwardPendingPlayerId] = useState('')
  const [quizAwardPendingPlayerId, setQuizAwardPendingPlayerId] = useState('')
  const quizAwardInFlight = useRef(false)
  const [loginForm, setLoginForm] = useState({
    loginName: '',
    password: '',
  })
  const [setupForm, setSetupForm] = useState({
    confirmPassword: '',
    displayName: '',
    loginName: '',
    password: '',
  })
  const [createPlayerForm, setCreatePlayerForm] = useState({
    displayName: '',
    startingGold: '250',
  })
  const [goldForm, setGoldForm] = useState({
    amount: '',
  })

  const isAdmin = useMemo(() => isAdminProfile(profile), [profile])
  const viewingAdmin = pathname === ADMIN_PATH
  const viewingAttendance = pathname === ATTENDANCE_PATH
  const viewingBooks = pathname === BOOKS_PATH
  const viewingGame = pathname === GAME_PATH
  const viewingWord = pathname === WORD_PATH
  const viewingMemory = pathname === MEMORY_PATH
  const viewingProfiles = pathname === PROFILES_PATH
  const viewingProgram = pathname === PROGRAM_PATH
  const viewingQuiz = pathname === QUIZ_PATH
  const rewardPlayers = useRewardPlayers({
    enabled: isAdmin && (viewingMemory || viewingQuiz),
    refreshKey: `${pathname}:${memoryRewardsOpen}:${quizRewardsOpen}`,
    players,
  })
  const viewingShop = pathname === SHOP_PATH
  const viewingHome = pathname === DEFAULT_PATH
  const readyForProtectedView = !authLoading && !profileLoading && session && profile
  const showGameScene =
    !viewingAttendance &&
    !viewingBooks &&
    !viewingGame &&
    !viewingWord &&
    !viewingMemory &&
    !viewingProfiles &&
    !viewingProgram &&
    !viewingQuiz &&
    !viewingAdmin &&
    !viewingShop &&
    Boolean(viewedPlayer)
  const showMaySpecialAnnouncement = viewingHome && !viewedPlayer
  const isTeachingFullscreen = isMemoryFullscreen || isQuizFullscreen
  useEffect(() => {
    if (adminStatusError) {
      setSetupMessage({
        type: 'error',
        text: adminStatusError,
      })
    }
  }, [adminStatusError])

  useEffect(() => {
    if (profileError) {
      setLoginMessage({
        type: 'error',
        text: profileError,
      })
    }
  }, [profileError])

  useEffect(() => {
    const handleFullscreenChange = () => {
      const isFullscreen = Boolean(document.fullscreenElement)
      setIsMemoryFullscreen(isFullscreen && window.location.pathname === MEMORY_PATH)
      setIsQuizFullscreen(isFullscreen && window.location.pathname === QUIZ_PATH)
    }

    document.addEventListener('fullscreenchange', handleFullscreenChange)

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
    }
  }, [setIsMemoryFullscreen, setIsQuizFullscreen])

  useEffect(() => {
    if ((!viewingAdmin && !viewingAttendance && !viewingMemory && !viewingQuiz) || !isAdmin || !accessToken) {
      return
    }

    loadPlayers()
  }, [accessToken, isAdmin, loadPlayers, viewingAdmin, viewingAttendance, viewingMemory, viewingQuiz])

  useEffect(() => {
    if (!shopNotice.text) {
      return undefined
    }

    const timeoutId = window.setTimeout(() => {
      setShopNotice(createEmptyMessage())
    }, SHOP_NOTICE_DURATION)

    return () => {
      window.clearTimeout(timeoutId)
    }
  }, [shopNotice])

  useEffect(() => {
    let isCurrent = true

    const loadShopPlayerInventory = async () => {
      if (!shopPlayerId) {
        setShopPlayerInventory([])
        return
      }

      try {
        const data = await fetchPlayerAquarium(shopPlayerId)

        if (isCurrent) {
          setShopPlayerInventory(data.fish ?? [])
        }
      } catch {
        if (isCurrent) {
          setShopPlayerInventory([])
        }
      }
    }

    loadShopPlayerInventory()

    return () => {
      isCurrent = false
    }
  }, [shopPlayerId])

  const handleToggleAuthMenu = () => {
    setAuthMenuOpen((current) => !current)
    setProfileMenuOpen(false)
  }

  const handleOpenProfileMenu = () => {
    setProfileMenuOpen(false)
    setAuthMenuOpen(false)
    closeCompactNav()
    navigate(PROFILES_PATH)
  }

  const handleToggleNavCollapsed = () => {
    toggleNavigation()
    setAuthMenuOpen(false)
    setProfileMenuOpen(false)
  }

  const handleLoginChange = (event) => {
    const { name, value } = event.target
    setLoginForm((current) => ({
      ...current,
      [name]: value,
    }))
  }

  const handleBootstrapChange = (event) => {
    const { name, value } = event.target
    setSetupForm((current) => ({
      ...current,
      [name]: value,
    }))
  }

  const handleCreatePlayerChange = (event) => {
    const { name, value } = event.target
    setCreatePlayerForm((current) => ({
      ...current,
      [name]: value,
    }))
  }

  const handleMemoryVerseChange = (event) => {
    const { name, value } = event.target
    setMemoryVerseForm((current) => ({
      ...current,
      [name]: value,
    }))
  }

  const handleQuizAwardChange = (playerId, value) => {
    setQuizAwardScores((current) => ({
      ...current,
      [playerId]: value,
    }))
  }

  const handleQuizDraftChange = (event) => {
    setQuizDraftText(event.target.value)
    setQuizDraftResult(createEmptyMessage())
  }

  const handleGoldFormChange = (event) => {
    const { name, value } = event.target
    setGoldForm((current) => ({
      ...current,
      [name]: value,
    }))
  }

  const handleLogin = async (event) => {
    event.preventDefault()
    setLoginMessage(createEmptyMessage())
    setSetupMessage(createEmptyMessage())
    setAuthPending(true)

    try {
      const data = await loginAdmin({
        loginName: normalizeLoginName(loginForm.loginName),
        password: loginForm.password,
      })

      await applySession(data.session)
      setLoginForm({
        loginName: '',
        password: '',
      })
      setAuthMenuOpen(false)
      setProfileMenuOpen(false)
    } catch (error) {
      setLoginMessage({
        type: 'error',
        text: error.message,
      })
    } finally {
      setAuthPending(false)
    }
  }

  const handleCreateAdmin = async (event) => {
    event.preventDefault()
    setSetupMessage(createEmptyMessage())
    setAuthPending(true)

    try {
      if (setupForm.password.length < 6) {
        throw new Error('Choose a password with at least 6 characters.')
      }

      if (setupForm.password !== setupForm.confirmPassword) {
        throw new Error('The password confirmation does not match.')
      }

      const data = await bootstrapAdminAccount({
        displayName: setupForm.displayName,
        loginName: normalizeLoginName(setupForm.loginName),
        password: setupForm.password,
      })

      await applySession(data.session)
      setHasAdmin(true)
      setSetupForm({
        confirmPassword: '',
        displayName: '',
        loginName: '',
        password: '',
      })
      setAuthMenuOpen(false)
      navigate(ADMIN_PATH)
    } catch (error) {
      setSetupMessage({
        type: 'error',
        text: error.message,
      })
    } finally {
      setAuthPending(false)
    }
  }

  const handleCreatePlayer = async (event) => {
    event.preventDefault()
    setCreatePlayerResult(createEmptyMessage())
    setCreatePlayerPending(true)

    try {
      const startingGold = Number(createPlayerForm.startingGold)

      if (!accessToken) {
        throw new Error('Your admin session is missing. Please log in again.')
      }

      if (!Number.isInteger(startingGold) || startingGold < 0) {
        throw new Error('Starting gold must be a whole number that is zero or higher.')
      }

      const data = await createPlayer(accessToken, {
        displayName: createPlayerForm.displayName,
        startingGold,
      })

      setCreatePlayerForm({
        displayName: '',
        startingGold: String(startingGold),
      })
      setCreatePlayerResult({
        type: 'success',
        text: `Player "${data.player.displayName}" created.`,
      })
      setDeleteResult(createEmptyMessage())

      await loadPlayers({
        preferredPlayerId: data.player.id,
        preserveSelection: false,
      })
      await loadPublicPlayers({
        preferredPlayerId: data.player.id,
        preserveSelection: false,
      })
      setAdminSection(ADMIN_SECTIONS.manageGold)
    } catch (error) {
      setCreatePlayerResult({
        type: 'error',
        text: error.message,
      })
    } finally {
      setCreatePlayerPending(false)
    }
  }

  const handleAdjustGold = async (event) => {
    event.preventDefault()
    setGoldResult(createEmptyMessage())
    setGoldPending(true)

    try {
      const amount = Number(goldForm.amount)

      if (!accessToken) {
        throw new Error('Your admin session is missing. Please log in again.')
      }

      if (!selectedPlayerId) {
        throw new Error('Select a player first.')
      }

      if (!Number.isInteger(amount) || amount === 0) {
        throw new Error('Enter a whole number that is not zero.')
      }

      const data = await adjustPlayerGold(accessToken, {
        amount,
        playerId: selectedPlayerId,
      })

      setGoldForm({ amount: '' })
      setGoldResult({
        type: 'success',
        text: `${formatGoldChange(amount)} gold applied to ${data.player.display_name}. New balance: ${data.player.gold}.`,
      })
      setDeleteResult(createEmptyMessage())
      applyPlayerUpdate(data.player)
    } catch (error) {
      setGoldResult({
        type: 'error',
        text: error.message,
      })
    } finally {
      setGoldPending(false)
    }
  }

  const handleQuickGoldAmount = (amount) => {
    setGoldForm({
      amount: String(amount),
    })
  }

  const handleRunMemoryVerse = (event) => {
    event.preventDefault()

    if (!memoryVerseForm.reference.trim() && !memoryVerseForm.text.trim()) {
      setMemoryVerseResult({
        type: 'error',
        text: 'Add the book title or the verse text first.',
      })
      return
    }

    setActiveMemoryVerse({
      coveredCount: 0,
      coveredWordIndexes: [],
      reference: memoryVerseForm.reference.trim(),
      text: memoryVerseForm.text.trim(),
      undoneCoveredWordIndexes: [],
    })
    setMemoryVerseEditorOpen(false)
    setMemoryControlsOpen(true)
    setMemoryVerseResult({
      type: 'success',
      text: 'Memory verse helper is ready.',
    })
  }

  const handleCoverNext = () => {
    setActiveMemoryVerse((current) => {
      const totalWords = getMemoryVerseWordCount(current.text)
      const coveredWordIndexes = getCoveredWordIndexes(current, totalWords)
      const nextWordIndex = getRandomUncoveredWordIndex(totalWords, coveredWordIndexes)

      if (nextWordIndex === null) {
        return current
      }

      return {
        ...current,
        coveredCount: Math.min(coveredWordIndexes.length + 1, totalWords),
        coveredWordIndexes: [...coveredWordIndexes, nextWordIndex],
        undoneCoveredWordIndexes: [],
      }
    })
  }

  const handleUndoCover = () => {
    setActiveMemoryVerse((current) => {
      const totalWords = getMemoryVerseWordCount(current.text)
      const coveredWordIndexes = getCoveredWordIndexes(current, totalWords)

      if (!coveredWordIndexes.length) {
        return current
      }

      const nextCoveredWordIndexes = coveredWordIndexes.slice(0, -1)
      const undoneWordIndex = coveredWordIndexes[coveredWordIndexes.length - 1]

      return {
        ...current,
        coveredCount: nextCoveredWordIndexes.length,
        coveredWordIndexes: nextCoveredWordIndexes,
        undoneCoveredWordIndexes: [undoneWordIndex, ...(current.undoneCoveredWordIndexes || [])],
      }
    })
  }

  const handleRedoCover = () => {
    setActiveMemoryVerse((current) => {
      const totalWords = getMemoryVerseWordCount(current.text)
      const coveredWordIndexes = getCoveredWordIndexes(current, totalWords)
      const [redoWordIndex, ...remainingUndoneWordIndexes] = current.undoneCoveredWordIndexes || []

      if (redoWordIndex === undefined) {
        const nextWordIndex = getRandomUncoveredWordIndex(totalWords, coveredWordIndexes)

        if (nextWordIndex === null) {
          return current
        }

        return {
          ...current,
          coveredCount: Math.min(coveredWordIndexes.length + 1, totalWords),
          coveredWordIndexes: [...coveredWordIndexes, nextWordIndex],
          undoneCoveredWordIndexes: [],
        }
      }

      return {
        ...current,
        coveredCount: Math.min(coveredWordIndexes.length + 1, totalWords),
        coveredWordIndexes: [...coveredWordIndexes, redoWordIndex],
        undoneCoveredWordIndexes: remainingUndoneWordIndexes,
      }
    })
  }

  const handleResetCover = () => {
    setActiveMemoryVerse((current) => ({
      ...current,
      coveredCount: 0,
      coveredWordIndexes: [],
      undoneCoveredWordIndexes: [],
    }))
  }

  const handleCoverAll = () => {
    setActiveMemoryVerse((current) => {
      const totalWords = getMemoryVerseWordCount(current.text)

      return {
        ...current,
        coveredCount: totalWords,
        coveredWordIndexes: shuffleWordIndexes(totalWords),
        undoneCoveredWordIndexes: [],
      }
    })
  }

  const handleQuizQuestionChange = (questionId, field, value) => {
    setQuizQuestions((current) => {
      if (field.startsWith('choice-')) {
        const choiceIndex = Number(field.replace('choice-', ''))

        return current.map((question) => {
          if (question.id !== questionId) {
            return question
          }

          const nextChoices = [...question.choices]
          nextChoices[choiceIndex] = value

          return {
            ...question,
            choices: nextChoices,
          }
        })
      }

      return current.map((question) => (question.id === questionId ? { ...question, [field]: value } : question))
    })
  }

  const handleOrganizeQuizDraft = () => {
    if (!quizDraftText.trim()) {
      setQuizDraftResult({
        type: 'error',
        text: 'Paste the quiz text first.',
      })
      return
    }

    const nextQuestions = parseQuizDraftText(quizDraftText)
    const filledQuestions = nextQuestions.filter((question) => question.prompt || question.choices.some(Boolean))

    setQuizQuestions(nextQuestions)
    setQuizPreviewOpen(true)
    setQuizDraftResult({
      type: filledQuestions.length ? 'success' : 'error',
      text: filledQuestions.length
        ? `Organized ${filledQuestions.length} question${filledQuestions.length === 1 ? '' : 's'} into the quiz editor.`
        : 'I could not find questions yet. Try using lines like "1. Question", "A. Option", and "Answer: B".',
    })
    setQuizCurrentIndex(-1)
    setQuizAnswersOpen(false)
    setQuizRewardsOpen(false)
  }

  const handleStartQuiz = () => {
    if (!quizQuestions.length) {
      setQuizAwardResult({
        type: 'error',
        text: 'Set up the quiz questions first.',
      })
      return
    }

    setQuizCurrentIndex(0)
    setQuizAwardResult(createEmptyMessage())
    setQuizAnswersOpen(false)
    setQuizRewardsOpen(false)
  }

  const handlePreviousQuizQuestion = () => {
    setQuizCurrentIndex((current) => Math.max(current - 1, 0))
  }

  const handleNextQuizQuestion = () => {
    setQuizCurrentIndex((current) => {
      const quizItemCount = quizQuestions.length + 1

      if (!quizItemCount) {
        return -1
      }

      return Math.min(current + 1, quizItemCount - 1)
    })
  }

  const handleOpenQuizAnswers = () => {
    const quizItemCount = quizQuestions.length + 1

    if (!quizItemCount || quizCurrentIndex < quizItemCount - 1) {
      setQuizAwardResult({
        type: 'error',
        text: 'Finish the quiz first before showing the answers.',
      })
      return
    }

    setQuizAnswersOpen(true)
    setQuizRewardsOpen(false)
  }

  const handleOpenQuizRewards = () => {
    if (!quizAnswersOpen) {
      setQuizAwardResult({
        type: 'error',
        text: 'Show all answers first before giving quiz rewards.',
      })
      return
    }

    setQuizRewardsOpen(true)
  }

  const handleCloseQuizRewards = () => {
    setQuizRewardsOpen(false)
    setQuizAnswersOpen(true)
  }

  const handleBackToQuizEditor = () => {
    setQuizAnswersOpen(false)
    setQuizRewardsOpen(false)
    setQuizCurrentIndex(-1)
    setQuizAwardResult(createEmptyMessage())
  }

  const handleAwardMemoryGold = async (playerId) => {
    setVerseAwardResult(createEmptyMessage())
    setAwardPendingPlayerId(playerId)

    try {
      if (!accessToken || !isAdmin) {
        throw new Error('Sign in as admin to reward players.')
      }

      const presentPlayers = await fetchPresentRewardPlayers()
      if (!presentPlayers.some((player) => player.id === playerId)) {
        throw new Error('This player must be visible and marked present in today\'s attendance before receiving a reward.')
      }

      const aquarium = await fetchPlayerAquarium(playerId)
      const ownsHermitCrab = (aquarium.fish ?? []).some(
        (item) => item.slug === HERMIT_CRAB_SLUG && Number(item.quantity) > 0,
      )
      const totalReward = MEMORY_VERSE_GOLD_REWARD + (ownsHermitCrab ? HERMIT_CRAB_MEMORY_BONUS : 0)

      const data = await adjustPlayerGold(accessToken, {
        amount: totalReward,
        playerId,
      })

      setVerseAwardResult({
        type: 'success',
        text: ownsHermitCrab
          ? `+${totalReward} gold added to ${data.player.display_name}. Hermit Crab bonus included.`
          : `+${totalReward} gold added to ${data.player.display_name}.`,
      })
      applyPlayerUpdate(data.player)
    } catch (error) {
      setVerseAwardResult({
        type: 'error',
        text: error.message,
      })
    } finally {
      setAwardPendingPlayerId('')
    }
  }

  const handleAwardBooksGold = async (playerId) => {
    setBooksAwardResult(createEmptyMessage())
    setBooksAwardPendingPlayerId(playerId)

    try {
      if (!accessToken || !isAdmin) {
        throw new Error('Sign in as admin to reward players.')
      }

      const data = await adjustPlayerGold(accessToken, {
        amount: BOOKS_GAME_GOLD_REWARD,
        playerId,
      })

      setBooksAwardResult({
        type: 'success',
        text: `+${BOOKS_GAME_GOLD_REWARD} gold added to ${data.player.display_name}.`,
      })
      applyPlayerUpdate(data.player)
      return true
    } catch (error) {
      setBooksAwardResult({
        type: 'error',
        text: error.message,
      })
      return false
    } finally {
      setBooksAwardPendingPlayerId('')
    }
  }

  const handleAttendanceChange = async ({ date, goldDelta, player, present }) => {
    if (!accessToken || !isAdmin) {
      throw new Error('Sign in as admin to update attendance.')
    }

    await saveAttendanceRecord(accessToken, {
      dateId: date.id,
      playerId: player.id,
      present,
    })

    const data = await adjustPlayerGold(accessToken, {
      amount: goldDelta,
      playerId: player.id,
    })

    applyPlayerUpdate(data.player)
  }

  const handleAwardQuizGold = async () => {
    if (quizAwardInFlight.current) return
    quizAwardInFlight.current = true
    setQuizAwardResult(createEmptyMessage())
    setQuizAwardPendingPlayerId('all')

    try {
      if (!accessToken || !isAdmin) {
        throw new Error('Sign in as admin to reward players.')
      }

      const perfectQuizScore = quizQuestions.reduce(
        (total, question) => total + getQuizQuestionPoints(question),
        MEMORY_VERSE_QUIZ_POINTS,
      )
      const todayKey = createLocalDateKey()
      const presentPlayers = await fetchPresentRewardPlayers()
      const awards = buildQuizAwards(presentPlayers, quizAwardScores, perfectQuizScore)
      const { completed, failed } = await settleQuizAwards(
        awards, async ({ amount, player, score }) => {
          let bonusAwarded = false
          let bonusAmount = 0

          if (score === perfectQuizScore && !hasBettaQuizBonusClaim(player.id, todayKey)) {
            const aquarium = await fetchPlayerAquarium(player.id)
            const ownsMayBetta = (aquarium.fish ?? []).some(
              (item) => item.slug === MAY_EVENT_BETTA_SLUG && Number(item.quantity) > 0,
            )

            if (ownsMayBetta) {
              bonusAmount = BETTA_PERFECT_QUIZ_BONUS
              bonusAwarded = true
            }
          }

          const data = await adjustPlayerGold(accessToken, {
            amount: amount + bonusAmount,
            playerId: player.id,
          })

          let warning = ''
          if (bonusAwarded) {
            try { saveBettaQuizBonusClaim(player.id, todayKey) }
            catch { warning = 'Gold was saved, but the daily Betta bonus record could not be saved on this device.' }
          }

          return {
            bonusAwarded,
            player: data.player,
            warning,
          }
        },
      )
      const updatedPlayers = completed.filter((result) => result.amount > 0).map((result) => result.player)
      const bettaBonusCount = completed.filter((result) => result.bonusAwarded).length
      const completedIds = new Set(completed.map((result) => result.playerId))
      // Keep only failed scores available for retry; never resubmit confirmed rewards.
      setQuizAwardScores((current) => Object.fromEntries(Object.entries(current).filter(([id]) => !completedIds.has(id))))
      applyPlayerUpdates(updatedPlayers)
      const warning = completed.find((result) => result.warning)?.warning || ''

      setQuizAwardResult({
        type: failed.length || warning ? 'error' : 'success',
        text: `Quiz gold added to ${updatedPlayers.length} player${updatedPlayers.length === 1 ? '' : 's'}.${
          bettaBonusCount ? ` Blue Betta perfect-score bonus added to ${bettaBonusCount} player${bettaBonusCount === 1 ? '' : 's'}.` : ''
        }${failed.length ? ` Not saved: ${failed.map((result) => result.message).join(' ')} Retry the remaining scores only.` : ''}${warning ? ` ${warning}` : ''}`,
      })
    } catch (error) {
      setQuizAwardResult({
        type: 'error',
        text: error.message,
      })
    } finally {
      quizAwardInFlight.current = false
      setQuizAwardPendingPlayerId('')
    }
  }

  const handleDeletePlayer = async () => {
    setDeleteResult(createEmptyMessage())
    setDeletePending(true)

    try {
      if (!accessToken) {
        throw new Error('Your admin session is missing. Please log in again.')
      }

      if (!selectedPlayerId || !selectedPlayer) {
        throw new Error('Select a player first.')
      }

      const confirmed = window.confirm(
        `Delete ${selectedPlayer.display_name}? This permanently removes the player and saved data.`,
      )

      if (!confirmed) {
        return
      }

      const deletedPlayerId = selectedPlayer.id
      const data = await deletePlayer(accessToken, deletedPlayerId)

      setDeleteResult({
        type: 'success',
        text: `${data.player.display_name} was deleted permanently.`,
      })
      setGoldResult(createEmptyMessage())

      await loadPlayers({
        preserveSelection: false,
      })
      await loadPublicPlayers({
        preserveSelection: viewedPlayerId !== deletedPlayerId,
      })
    } catch (error) {
      setDeleteResult({
        type: 'error',
        text: error.message,
      })
    } finally {
      setDeletePending(false)
    }
  }

  const handleSignOut = async () => {
    await signOut()
    setProfile(null)
    resetPlayerDirectory()
    setShopPendingSlug('')
    setShopNotice(createEmptyMessage())
    setAuthMenuOpen(false)
    setProfileMenuOpen(false)
    setLoginMessage(createEmptyMessage())
    setCreatePlayerResult(createEmptyMessage())
    setGoldResult(createEmptyMessage())
    setDeleteResult(createEmptyMessage())
    setVerseAwardResult(createEmptyMessage())
    setQuizAwardResult(createEmptyMessage())
    setMemoryRewardsOpen(false)
    setQuizAnswersOpen(false)
    setQuizRewardsOpen(false)
    closeCompactNav()
    navigate(DEFAULT_PATH)
  }

  const handleToggleAdmin = () => {
    setAuthMenuOpen(false)
    setProfileMenuOpen(false)
    closeCompactNav()
    navigate(viewingAdmin ? DEFAULT_PATH : ADMIN_PATH)
  }

  const handleOpenMemoryVerse = () => {
    setAuthMenuOpen(false)
    setProfileMenuOpen(false)
    closeCompactNav()
    navigate(MEMORY_PATH)
  }

  const handleOpenProgram = () => {
    setAuthMenuOpen(false)
    setProfileMenuOpen(false)
    closeCompactNav()
    navigate(PROGRAM_PATH)
  }

  const handleOpenAttendance = () => {
    setAuthMenuOpen(false)
    setProfileMenuOpen(false)
    closeCompactNav()
    navigate(ATTENDANCE_PATH)
  }

  const handleOpenBooks = () => {
    setAuthMenuOpen(false)
    setProfileMenuOpen(false)
    closeCompactNav()
    navigate(BOOKS_PATH)
  }

  const handleOpenGame = (path) => {
    setAuthMenuOpen(false)
    setProfileMenuOpen(false)
    closeCompactNav()
    navigate(path)
  }

  const handleOpenHome = () => {
    setAuthMenuOpen(false)
    setProfileMenuOpen(false)
    setViewedPlayerId('')
    closeCompactNav()
    navigate(DEFAULT_PATH)
  }

  const handleShowMemoryVerseEditor = () => {
    setMemoryVerseEditorOpen(true)
    setMemoryControlsOpen(true)
  }

  const handleToggleMemoryFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
        return
      }

      await document.documentElement.requestFullscreen()
    } catch (error) {
      setMemoryVerseResult({
        type: 'error',
        text: error.message || 'Unable to enter full screen mode.',
      })
    }
  }

  const handleIncreaseMemoryFont = () => {
    setMemoryFontScale((current) => clampMemoryFontSize(current + 0.4))
  }

  const handleDecreaseMemoryFont = () => {
    setMemoryFontScale((current) => clampMemoryFontSize(current - 0.4))
  }

  const handleToggleQuizFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
        return
      }

      await document.documentElement.requestFullscreen()
    } catch (error) {
      setQuizAwardResult({
        type: 'error',
        text: error.message || 'Unable to enter full screen mode.',
      })
    }
  }

  const handleIncreaseQuizFont = () => {
    setQuizFontScale((current) => clampMemoryFontSize(current + 0.4))
  }

  const handleDecreaseQuizFont = () => {
    setQuizFontScale((current) => clampMemoryFontSize(current - 0.4))
  }

  const handleOpenQuiz = () => {
    setAuthMenuOpen(false)
    setProfileMenuOpen(false)
    setQuizAnswersOpen(false)
    setQuizRewardsOpen(false)
    closeCompactNav()
    navigate(QUIZ_PATH)
  }

  const handleOpenShop = () => {
    setAuthMenuOpen(false)
    setProfileMenuOpen(false)
    closeCompactNav()
    navigate(SHOP_PATH)
  }

  const handleShopPlayerChange = (event) => {
    setShopPlayerId(event.target.value)
    setShopNotice(createEmptyMessage())
  }

  const handleBuyShopItem = async (item) => {
    setShopNotice(createEmptyMessage())

    if (!accessToken || !isAdmin) {
      setShopNotice({
        type: 'warning',
        text: 'Sign in as admin first before buying from the shop.',
      })
      return
    }

    if (!shopPlayer) {
      setShopNotice({
        type: 'warning',
        text: 'Choose a player first before buying an item.',
      })
      return
    }

    if (shopPlayer.gold < item.price) {
      setShopNotice({
        type: 'warning',
        text: `${shopPlayer.display_name} does not have enough gold for ${item.name}.`,
      })
      return
    }

    setShopPendingSlug(item.slug)

    try {
      const data = await buyItemForPlayer(accessToken, {
        itemSlug: item.slug,
        playerId: shopPlayer.id,
      })

      applyPlayerUpdate(data.player)

      if (viewedPlayerId === data.player.id) {
        await loadViewedPlayerAquarium(data.player.id)
      }

      if (shopPlayerId === data.player.id) {
        const aquariumData = await fetchPlayerAquarium(data.player.id)
        setShopPlayerInventory(aquariumData.fish ?? [])
      }

      setShopNotice({
        type: 'success',
        text: `${data.item.name} bought for ${data.player.display_name}. ${data.player.gold} gold left.`,
      })
    } catch (error) {
      setShopNotice({
        type: 'warning',
        text: error.message,
      })
    } finally {
      setShopPendingSlug('')
    }
  }

  const handleSelectViewedPlayer = (playerId) => {
    setViewedPlayerId(playerId)
    setProfileMenuOpen(false)
    closeCompactNav()

    if (pathname !== DEFAULT_PATH) {
      navigate(DEFAULT_PATH)
    }
  }

  return (
    <div className={`portal-shell ${showGameScene ? 'game-mode' : 'auth-mode'}`}>
      {showGameScene ? (
        <div className="portal-scene">
          <AquariumScene
            key={viewedPlayer?.id ?? 'no-player'}
            movable={false}
            ownedFish={aquariumFish}
            playerDisplayName={viewedPlayer?.display_name ?? ''}
            playerGold={viewedPlayer?.gold ?? 0}
            playerId={viewedPlayer?.id ?? ''}
            playerLoginName={viewedPlayer?.login_name ?? ''}
          />
        </div>
      ) : null}

      <div
        className={`portal-overlay top-layout ${isTeachingFullscreen ? 'fullscreen-active' : ''} ${isCompactNav ? 'compact-nav-mode' : ''}`}
      >
        {!isTeachingFullscreen && isCompactNav ? (
          <CompactNavToggle onClick={handleToggleNavCollapsed} open={navDrawerOpen} />
        ) : null}

        {!isTeachingFullscreen && isCompactNav && navDrawerOpen ? (
          <button
            aria-label="Close menu"
            className="compact-nav-backdrop"
            onClick={closeCompactNav}
            type="button"
          />
        ) : null}

        {isTeachingFullscreen ? null : (
          <GameTopBar
            authMenuOpen={authMenuOpen}
            authPending={authPending}
            hasAdmin={hasAdmin}
            isAdmin={isAdmin}
            isCompactNav={isCompactNav}
            loginForm={loginForm}
            loginMessage={loginMessage}
            navCollapsed={navCollapsed}
            navDrawerOpen={navDrawerOpen}
            onBootstrapChange={handleBootstrapChange}
            onCloseCompactNav={closeCompactNav}
            onCreateAdmin={handleCreateAdmin}
            onLogin={handleLogin}
            onLoginChange={handleLoginChange}
            onOpenAdmin={handleToggleAdmin}
            onOpenAttendance={handleOpenAttendance}
            onOpenBooks={handleOpenBooks}
            onOpenGame={() => handleOpenGame(GAME_PATH)}
            onOpenWord={() => handleOpenGame(WORD_PATH)}
            onOpenHome={handleOpenHome}
            onOpenMemoryVerse={handleOpenMemoryVerse}
            onOpenProfileMenu={handleOpenProfileMenu}
            onOpenProgram={handleOpenProgram}
            onOpenQuiz={handleOpenQuiz}
            onOpenShop={handleOpenShop}
            onSelectViewedPlayer={handleSelectViewedPlayer}
            onSignOut={handleSignOut}
            onToggleAuthMenu={handleToggleAuthMenu}
            onToggleNavCollapsed={handleToggleNavCollapsed}
            profile={profile}
            profileMenuOpen={profileMenuOpen}
            publicPlayers={publicPlayers}
            setupForm={setupForm}
            setupMessage={setupMessage}
            viewedPlayer={viewedPlayer}
            viewingAdmin={viewingAdmin}
            viewingAttendance={viewingAttendance}
            viewingBooks={viewingBooks}
            viewingGame={viewingGame}
            viewingWord={viewingWord}
            viewingHome={viewingHome}
            viewingMemory={viewingMemory}
            viewingProfiles={viewingProfiles}
            viewingProgram={viewingProgram}
            viewingQuiz={viewingQuiz}
            viewingShop={viewingShop}
          />
        )}

        {viewingShop && shopNotice.text ? (
          <div
            className={`shop-floating-notice ${shopNotice.type || 'warning'}`}
          >
            <strong>{shopNotice.type === 'success' ? 'Purchase complete' : 'Shop notice'}</strong>
            <span>{shopNotice.text}</span>
          </div>
        ) : null}

        <main className="layout-main">
          {returnToProgram && (viewingBooks || viewingMemory || viewingQuiz) ? <button type="button" className="ghost-button compact-button program-return-button" onClick={() => { setReturnToProgram(false); handleOpenProgram() }}>Back to Program</button> : null}
          {showMaySpecialAnnouncement ? <MaySpecialAnnouncement onOpenShop={handleOpenShop} /> : null}

          {viewingProfiles ? (
            <div className="profiles-stage">
              <ProfilesPage
                onSelectPlayer={handleSelectViewedPlayer}
                players={publicPlayers}
                selectedPlayerId={viewedPlayerId}
              />
            </div>
          ) : null}

          {viewingProgram && isAdmin ? <ProgramPage onOpenActivity={(activity) => { setReturnToProgram(true); navigate(activity.path) }} /> : null}

          {viewingAttendance && isAdmin ? (
            <div className="attendance-stage">
              <AttendancePage
                accessToken={accessToken}
                canEdit
                loadPlayerAquarium={fetchPlayerAquarium}
                onAttendanceChange={handleAttendanceChange}
                players={(players.length ? players : publicPlayers).filter((player) => !player.attendance_hidden)}
              />
            </div>
          ) : null}

          {viewingGame && isAdmin ? <ColorGamePage /> : null}
          {viewingWord && isAdmin ? <WordGamePage /> : null}

          {viewingBooks && isAdmin ? (
            <div className="books-stage">
              <BooksPage
                awardMessage={booksAwardResult}
                awardPendingPlayerId={booksAwardPendingPlayerId}
                onAwardPlayer={handleAwardBooksGold}
                players={players.length ? players : publicPlayers}
              />
            </div>
          ) : null}

          {viewingMemory && isAdmin ? (
            <div className="memory-stage">
              <MemoryVersePage
                activeMemoryVerse={activeMemoryVerse}
                awardPendingPlayerId={awardPendingPlayerId}
                isAdmin={isAdmin}
                isMemoryFullscreen={isMemoryFullscreen}
                memoryControlsOpen={memoryControlsOpen}
                memoryFontScale={memoryFontScale}
                memoryRewardsOpen={memoryRewardsOpen}
                memoryVerseEditorOpen={memoryVerseEditorOpen}
                memoryVerseForm={memoryVerseForm}
                memoryVerseResult={memoryVerseResult}
                onAwardPlayer={handleAwardMemoryGold}
                onCloseMemoryRewards={() => setMemoryRewardsOpen(false)}
                onCoverAll={handleCoverAll}
                onCoverNext={handleCoverNext}
                onDecreaseMemoryFont={handleDecreaseMemoryFont}
                onIncreaseMemoryFont={handleIncreaseMemoryFont}
                onMemoryVerseChange={handleMemoryVerseChange}
                onOpenMemoryRewards={() => setMemoryRewardsOpen(true)}
                onRedoCover={handleRedoCover}
                onResetCover={handleResetCover}
                onRunMemoryVerse={handleRunMemoryVerse}
                onShowMemoryVerseEditor={handleShowMemoryVerseEditor}
                onToggleMemoryControls={() => setMemoryControlsOpen((current) => !current)}
                onToggleMemoryFullscreen={handleToggleMemoryFullscreen}
                onUndoCover={handleUndoCover}
                players={rewardPlayers.players}
                playersLoading={playersLoading || rewardPlayers.loading}
                playersMessage={rewardPlayers.message.text ? rewardPlayers.message : playersMessage}
                verseAwardResult={verseAwardResult}
              />
            </div>
          ) : null}

          {viewingQuiz && isAdmin ? (
            <div className="memory-stage">
              <QuizPage
                activeMemoryVerse={activeMemoryVerse}
                isAdmin={isAdmin}
                isQuizFullscreen={isQuizFullscreen}
                onAwardPlayer={handleAwardQuizGold}
                onBackToQuizEditor={handleBackToQuizEditor}
                onCloseQuizPreview={() => setQuizPreviewOpen(false)}
                onCloseQuizRewards={handleCloseQuizRewards}
                onDecreaseQuizFont={handleDecreaseQuizFont}
                onIncreaseQuizFont={handleIncreaseQuizFont}
                onNextQuizQuestion={handleNextQuizQuestion}
                onOpenQuizAnswers={handleOpenQuizAnswers}
                onOpenQuizPreview={() => setQuizPreviewOpen(true)}
                onOpenQuizRewards={handleOpenQuizRewards}
                onOrganizeQuizDraft={handleOrganizeQuizDraft}
                onPreviousQuizQuestion={handlePreviousQuizQuestion}
                onQuizAwardChange={handleQuizAwardChange}
                onQuizDraftChange={handleQuizDraftChange}
                onQuizQuestionChange={handleQuizQuestionChange}
                onStartQuiz={handleStartQuiz}
                onToggleQuizFullscreen={handleToggleQuizFullscreen}
                players={rewardPlayers.players}
                playersLoading={playersLoading || rewardPlayers.loading}
                playersMessage={rewardPlayers.message.text ? rewardPlayers.message : playersMessage}
                quizAnswersOpen={quizAnswersOpen}
                quizAwardPendingPlayerId={quizAwardPendingPlayerId}
                quizAwardResult={quizAwardResult}
                quizAwardScores={quizAwardScores}
                quizCurrentIndex={quizCurrentIndex}
                quizDraftResult={quizDraftResult}
                quizDraftText={quizDraftText}
                quizFontScale={quizFontScale}
                quizPreviewOpen={quizPreviewOpen}
                quizQuestions={quizQuestions}
                quizRewardsOpen={quizRewardsOpen}
              />
            </div>
          ) : null}

          {viewingShop ? (
            <div className="shop-stage">
              <ShopPage
                isAdmin={isAdmin}
                onBuyItem={handleBuyShopItem}
                onCategoryChange={setShopCategory}
                onPlayerChange={handleShopPlayerChange}
                pendingItemSlug={shopPendingSlug}
                players={publicPlayers}
                selectedCategory={shopCategory}
                selectedPlayer={shopPlayer}
                selectedPlayerId={shopPlayerId}
                selectedPlayerItems={shopPlayerInventory}
              />
            </div>
          ) : null}

          {(viewingProgram || viewingAttendance || viewingBooks || viewingGame || viewingWord || viewingMemory || viewingQuiz) && !isAdmin ? (
            <section className="panel memory-locked-panel">
              <div className="eyebrow">Admin Only</div>
              <h2>This page is only for the admin.</h2>
              <p className="panel-copy">Sign in with the admin account to open and control this page.</p>
            </section>
          ) : null}

          {viewingAdmin && readyForProtectedView && isAdmin ? (
            <div className="admin-stage">
              <AdminPanel
                accessToken={accessToken}
                onPlayerUpdated={applyPlayerUpdate}
                adminSection={adminSection}
                createPlayerForm={createPlayerForm}
                createPlayerPending={createPlayerPending}
                createPlayerResult={createPlayerResult}
                deletePending={deletePending}
                deleteResult={deleteResult}
                goldForm={goldForm}
                goldPending={goldPending}
                goldResult={goldResult}
                onAdjustGold={handleAdjustGold}
                onCreatePlayer={handleCreatePlayer}
                onCreatePlayerChange={handleCreatePlayerChange}
                onDeletePlayer={handleDeletePlayer}
                onGoldFormChange={handleGoldFormChange}
                onLogout={handleSignOut}
                onQuickGoldAmount={handleQuickGoldAmount}
                onReturnToGame={() => navigate(DEFAULT_PATH)}
                onSectionChange={setAdminSection}
                onSelectPlayer={setSelectedPlayerId}
                players={players}
                playersLoading={playersLoading}
                playersMessage={playersMessage}
                profile={profile}
                selectedPlayer={selectedPlayer}
              />
            </div>
          ) : null}
        </main>
      </div>
    </div>
  )
}
