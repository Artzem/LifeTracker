// ── Types ─────────────────────────────────────────────────────────────────────

export interface DCExercise {
  id: string
  title: string
  xp: number
}

export interface DCDay {
  day: number
  title: string
  exercises: DCExercise[]
  concept: string
  note?: string
}

export interface DCState {
  completedExercises: string[]  // exercise ids checked off
  completedDays: number[]       // day numbers fully completed
  lastSessionDate: string | null
}

export interface DCSession {
  currentDay: DCDay
  completedExercises: string[]
  dayProgress: { completed: number; total: number; xpEarned: number; xpTotal: number }
  dayComplete: boolean
  allComplete: boolean
  overallProgress: { completedDays: number; totalDays: number }
}

// ── Course content ────────────────────────────────────────────────────────────

export const DC_COURSE: DCDay[] = [
  {
    day: 1,
    title: 'Text Manipulation',
    exercises: [
      { id: 'd1e1', title: 'Summarizing and editing text', xp: 50 },
      { id: 'd1e2', title: 'Find and replace', xp: 100 },
      { id: 'd1e3', title: 'Text summarization', xp: 100 },
    ],
    concept: 'Feeding text to the model and reshaping output',
  },
  {
    day: 2,
    title: 'Cost + Generation',
    exercises: [
      { id: 'd2e1', title: 'Calculating the cost', xp: 100 },
      { id: 'd2e2', title: 'Text generation', xp: 50 },
      { id: 'd2e3', title: 'Content generation', xp: 100 },
      { id: 'd2e4', title: 'Generating a product description', xp: 100 },
    ],
    concept: 'Understanding pricing + open-ended generation',
  },
  {
    day: 3,
    title: 'Shot Prompting',
    exercises: [
      { id: 'd3e1', title: 'Shot prompting', xp: 50 },
      { id: 'd3e2', title: 'Zero-shot prompting with reviews', xp: 100 },
      { id: 'd3e3', title: 'One-shot prompting: will it be enough?', xp: 100 },
      { id: 'd3e4', title: 'Few-shot prompting: all the examples!', xp: 100 },
    ],
    concept: 'Single concept, must stay together or it won\'t click',
  },
  {
    day: 4,
    title: 'Roles + System Messages',
    exercises: [
      { id: 'd4e1', title: 'Chat roles and system messages', xp: 50 },
      { id: 'd4e2', title: 'Utilizing system messages', xp: 100 },
      { id: 'd4e3', title: 'Adding guardrails', xp: 100 },
    ],
    concept: 'Controlling model behavior before conversation starts',
  },
  {
    day: 5,
    title: 'Assistant Role + Message Structure',
    exercises: [
      { id: 'd5e1', title: 'Utilizing the assistant role', xp: 50 },
      { id: 'd5e2', title: 'Structuring chat messages', xp: 100 },
      { id: 'd5e3', title: 'Adding assistant messages', xp: 100 },
      { id: 'd5e4', title: 'More assistant messages!', xp: 100 },
    ],
    concept: 'How the messages array is built — foundation for Day 6',
  },
  {
    day: 6,
    title: 'Multi-turn + Conversation History',
    exercises: [
      { id: 'd6e1', title: 'Multi-turn conversations with GPT', xp: 50 },
      { id: 'd6e2', title: 'Creating a conversation history', xp: 100 },
      { id: 'd6e3', title: 'Creating an AI chatbot', xp: 100 },
    ],
    concept: 'Stateful conversations — hardest concept, needs full focus',
  },
  {
    day: 7,
    title: 'Wrap-up',
    exercises: [
      { id: 'd7e1', title: 'Congratulations!', xp: 50 },
    ],
    concept: 'Course complete — rest of the time block is free for IDE practice',
    note: 'Short day — use remaining time to practice in your own IDE',
  },
]

// ── State ─────────────────────────────────────────────────────────────────────

export function getDefaultDCState(): DCState {
  return { completedExercises: [], completedDays: [], lastSessionDate: null }
}

function isDayUnlocked(dayNum: number, state: DCState): boolean {
  if (dayNum === 1) return true
  return state.completedDays.includes(dayNum - 1)
}

// ── Session generation ────────────────────────────────────────────────────────

export function generateDCSession(state: DCState): DCSession {
  const allComplete = DC_COURSE.every(d => state.completedDays.includes(d.day))

  // Current day: first unlocked, not-yet-completed day
  let currentDay = DC_COURSE[DC_COURSE.length - 1]
  for (const d of DC_COURSE) {
    if (!state.completedDays.includes(d.day) && isDayUnlocked(d.day, state)) {
      currentDay = d
      break
    }
  }
  // If all complete, show last day
  if (allComplete) currentDay = DC_COURSE[DC_COURSE.length - 1]

  const dayExerciseIds = currentDay.exercises.map(e => e.id)
  const completedInDay = dayExerciseIds.filter(id => state.completedExercises.includes(id))
  const xpEarned = currentDay.exercises
    .filter(e => state.completedExercises.includes(e.id))
    .reduce((s, e) => s + e.xp, 0)
  const xpTotal = currentDay.exercises.reduce((s, e) => s + e.xp, 0)

  return {
    currentDay,
    completedExercises: state.completedExercises,
    dayProgress: {
      completed: completedInDay.length,
      total: currentDay.exercises.length,
      xpEarned,
      xpTotal,
    },
    dayComplete: completedInDay.length === currentDay.exercises.length,
    allComplete,
    overallProgress: { completedDays: state.completedDays.length, totalDays: DC_COURSE.length },
  }
}

// ── Mutations ─────────────────────────────────────────────────────────────────

export function toggleExercise(state: DCState, exerciseId: string): DCState {
  const has = state.completedExercises.includes(exerciseId)
  return {
    ...state,
    completedExercises: has
      ? state.completedExercises.filter(id => id !== exerciseId)
      : [...state.completedExercises, exerciseId],
  }
}

export function completeDay(state: DCState, dayNum: number, today: string): DCState {
  const day = DC_COURSE.find(d => d.day === dayNum)
  const allExIds = day ? day.exercises.map(e => e.id) : []
  const merged = [...new Set([...state.completedExercises, ...allExIds])]
  return {
    completedExercises: merged,
    completedDays: state.completedDays.includes(dayNum)
      ? state.completedDays
      : [...state.completedDays, dayNum],
    lastSessionDate: today,
  }
}

// ── Auto-title utility ────────────────────────────────────────────────────────

export function getCurrentDCTitle(userId: string): string {
  try {
    const raw = localStorage.getItem(`datacamp_${userId}`)
    const state: DCState = raw ? JSON.parse(raw) : getDefaultDCState()
    const session = generateDCSession(state)
    return `DataCamp – Day ${session.currentDay.day}: ${session.currentDay.title}`
  } catch {
    return 'DataCamp – Day 1: Text Manipulation'
  }
}
