// ── Types ─────────────────────────────────────────────────────────────────────

export type Confidence = 1 | 2 | 3  // 1=confused, 2=understood, 3=solid

export interface ReactTopic {
  id: string
  title: string
  description: string
  type: 'concept' | 'project'
  exercise: string
  resourceUrl: string
  resourceLabel: string
  estimatedMinutes: number
}

export interface TopicRecord {
  topicIdx: number
  completedDate: string
  confidence: Confidence
  nextReviewDate: string
}

export interface ReactState {
  topicIdx: number
  history: TopicRecord[]
  lastSessionDate: string | null
  consecutiveSkips: number
}

export interface ReviewItem {
  topic: ReactTopic
  topicIdx: number
  completedDate: string
  confidence: Confidence
  focusTip: string
}

export interface ReactSession {
  date: string
  currentTopic: ReactTopic
  topicIdx: number
  reviewItem: ReviewItem | null
  notes: string[]
  progress: { done: number; total: number }
  alreadyCompletedToday: boolean
}

// ── Curriculum ────────────────────────────────────────────────────────────────

export const REACT_CURRICULUM: ReactTopic[] = [
  {
    id: 'css-styles',
    title: 'CSS styles',
    type: 'concept',
    description: 'Three ways to style in React: inline styles (object syntax), CSS modules, and className with external stylesheets.',
    exercise: 'Style a component 3 different ways: inline object, imported CSS file, and a conditional className.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+css+styles+bro+code',
    resourceLabel: 'YouTube: CSS styles',
    estimatedMinutes: 40,
  },
  {
    id: 'props',
    title: 'props',
    type: 'concept',
    description: 'Props pass data from parent to child. They are read-only — a child cannot modify its own props.',
    exercise: 'Create a Card component that accepts name, age, and img props. Render 3 cards with different data.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+props+tutorial+bro+code',
    resourceLabel: 'YouTube: props',
    estimatedMinutes: 45,
  },
  {
    id: 'conditional-rendering',
    title: 'conditional rendering',
    type: 'concept',
    description: 'Render different JSX based on conditions using ternary operators, && short-circuit, or if/else before the return.',
    exercise: 'Build a UserGreeting: show "Welcome back!" if isLoggedIn=true, else show a Login button. Toggle with a button.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+conditional+rendering+bro+code',
    resourceLabel: 'YouTube: conditional rendering',
    estimatedMinutes: 40,
  },
  {
    id: 'render-lists',
    title: 'render lists',
    type: 'concept',
    description: 'Use .map() to transform an array into JSX elements. Always provide a unique key prop to list items.',
    exercise: 'Create a list component that maps over an array and renders a styled item for each. Add a remove button.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+render+lists+map+key+bro+code',
    resourceLabel: 'YouTube: render lists',
    estimatedMinutes: 40,
  },
  {
    id: 'click-events',
    title: 'click events',
    type: 'concept',
    description: 'Handle user interactions with onClick. Understand the difference between calling and referencing a function.',
    exercise: 'Build buttons with handlers: one inline, one defined separately, one that receives the event object.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+click+events+bro+code',
    resourceLabel: 'YouTube: click events',
    estimatedMinutes: 35,
  },
  {
    id: 'usestate',
    title: 'useState() hook',
    type: 'concept',
    description: 'useState lets functional components hold and update local state. Every state change triggers a re-render.',
    exercise: 'Build a counter with +/- and reset. Then a toggle that shows/hides a paragraph. Two separate useState calls.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+useState+hook+bro+code',
    resourceLabel: 'YouTube: useState() hook',
    estimatedMinutes: 50,
  },
  {
    id: 'onchange',
    title: 'onChange event handler',
    type: 'concept',
    description: 'Controlled inputs bind an input\'s value to state via onChange. React controls the input, not the DOM.',
    exercise: 'Build a form with a text input and a select. Display a live preview of what the user types.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+onChange+event+handler+bro+code',
    resourceLabel: 'YouTube: onChange event handler',
    estimatedMinutes: 40,
  },
  {
    id: 'color-picker-app',
    title: 'color picker app',
    type: 'project',
    description: 'Combine useState + onChange to build a live color picker that updates a preview box in real time.',
    exercise: 'Build a color picker: <input type="color"> controls state, which sets the background-color of a preview div. Show the hex value.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+color+picker+app+bro+code',
    resourceLabel: 'YouTube: color picker app',
    estimatedMinutes: 60,
  },
  {
    id: 'updater-functions',
    title: 'updater functions',
    type: 'concept',
    description: 'When new state depends on old state, use the functional form: setCount(prev => prev + 1).',
    exercise: 'Compare setCount(count+1) called 3× fast vs setCount(c => c+1) called 3× fast — see the difference.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+updater+functions+bro+code',
    resourceLabel: 'YouTube: updater functions',
    estimatedMinutes: 35,
  },
  {
    id: 'update-objects',
    title: 'update OBJECTS in state',
    type: 'concept',
    description: 'Never mutate state directly. Spread the object and override just the changed property: setState({...prev, key: val}).',
    exercise: 'Store a user object {name, age, email} in state. Three inputs each update only their own field.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+update+objects+state+bro+code',
    resourceLabel: 'YouTube: update OBJECTS in state',
    estimatedMinutes: 40,
  },
  {
    id: 'update-arrays',
    title: 'update ARRAYS in state',
    type: 'concept',
    description: 'Use spread, filter, and map to create new arrays — never push/splice directly on state.',
    exercise: 'Build a list: add item (spread), remove by index (filter), clear all. Each creates a new array.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+update+arrays+state+bro+code',
    resourceLabel: 'YouTube: update ARRAYS in state',
    estimatedMinutes: 45,
  },
  {
    id: 'update-array-of-objects',
    title: 'update ARRAY of OBJECTS in state',
    type: 'concept',
    description: 'Combine array and object patterns: use .map() to find the target object and spread its changes.',
    exercise: 'Store [{id, name, done}] in state. Clicking a task toggles its done field without touching others.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+update+array+objects+state+bro+code',
    resourceLabel: 'YouTube: update ARRAY of OBJECTS in state',
    estimatedMinutes: 45,
  },
  {
    id: 'todo-list-app',
    title: 'to-do list app',
    type: 'project',
    description: 'Classic React project combining arrays in state, controlled inputs, rendering lists, and click events.',
    exercise: 'Build a full to-do: add tasks, display list, toggle done, delete task. Style with CSS.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+todo+list+app+bro+code',
    resourceLabel: 'YouTube: to-do list app',
    estimatedMinutes: 90,
  },
  {
    id: 'useeffect',
    title: 'useEffect() hook',
    type: 'concept',
    description: 'Run side effects after renders. Control when it fires with the dependency array.',
    exercise: 'Build 3 versions: runs every render (no deps), runs once (empty []), re-runs on dep change ([value]).',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+useEffect+hook+bro+code',
    resourceLabel: 'YouTube: useEffect() hook',
    estimatedMinutes: 60,
  },
  {
    id: 'digital-clock-app',
    title: 'digital clock app',
    type: 'project',
    description: 'Apply useEffect to set up a real-time interval and clean it up on unmount.',
    exercise: 'Build a digital clock: useEffect sets setInterval(fn, 1000), updates time state, cleanup calls clearInterval.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+digital+clock+app+bro+code',
    resourceLabel: 'YouTube: digital clock app',
    estimatedMinutes: 60,
  },
  {
    id: 'usecontext',
    title: 'useContext() hook',
    type: 'concept',
    description: 'Share state across the tree without prop drilling. Create a Context, wrap a Provider, consume with useContext.',
    exercise: 'Build a light/dark theme toggle. Store theme in Context, any nested component reads and toggles it.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+useContext+hook+bro+code',
    resourceLabel: 'YouTube: useContext() hook',
    estimatedMinutes: 55,
  },
  {
    id: 'useref',
    title: 'useRef() hook',
    type: 'concept',
    description: 'useRef gives direct DOM access and stores mutable values that don\'t trigger re-renders.',
    exercise: 'Build: 1) input that auto-focuses on mount, 2) a timer that stores the interval ID in a ref.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+useRef+hook+bro+code',
    resourceLabel: 'YouTube: useRef() hook',
    estimatedMinutes: 50,
  },
  {
    id: 'stopwatch-app',
    title: 'stopwatch app',
    type: 'project',
    description: 'Combine useRef + useState + useEffect to build a real stopwatch with start, stop, and reset.',
    exercise: 'Time in state (re-renders display), intervalId in a ref. Start sets interval, Stop clears it, Reset zeros state.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+stopwatch+app+bro+code',
    resourceLabel: 'YouTube: stopwatch app',
    estimatedMinutes: 75,
  },
]

// ── Spaced repetition ─────────────────────────────────────────────────────────

function nextReviewDays(confidence: Confidence): number {
  if (confidence === 3) return 21
  if (confidence === 2) return 5
  return 1
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr)
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

export function nextReviewDate(confidence: Confidence, today: string): string {
  return addDays(today, nextReviewDays(confidence))
}

function focusTip(confidence: Confidence, topic: ReactTopic): string {
  if (confidence === 1) return `You were confused on this — re-read/rewatch before trying the exercise again`
  if (confidence === 2) return `You understood it — try the exercise again from memory without looking at notes`
  return `You nailed it — can you explain it out loud to yourself in 60 seconds?`
}

// ── State ─────────────────────────────────────────────────────────────────────

export function getDefaultState(): ReactState {
  return { topicIdx: 0, history: [], lastSessionDate: null, consecutiveSkips: 0 }
}

// ── Session generation ────────────────────────────────────────────────────────

export function generateSession(state: ReactState, today: string): ReactSession {
  const notes: string[] = []
  const topicIdx = Math.min(state.topicIdx, REACT_CURRICULUM.length - 1)
  const currentTopic = REACT_CURRICULUM[topicIdx]

  // Check if already completed today
  const alreadyCompletedToday = state.history.some(
    r => r.topicIdx === topicIdx && r.completedDate === today
  )

  // Skip detection
  if (state.lastSessionDate) {
    const last = new Date(state.lastSessionDate)
    const now = new Date(today)
    const diffDays = Math.floor((now.getTime() - last.getTime()) / 86400000)
    if (diffDays > 1) {
      notes.push(`Back after ${diffDays - 1} day${diffDays > 2 ? 's' : ''} away — picking up right where you left off`)
    }
  }

  // Topic not completed last session
  if (state.consecutiveSkips > 0) {
    notes.push(`Still on "${currentTopic.title}" — mark it complete when you feel solid on it`)
  }

  if (state.consecutiveSkips >= 3) {
    notes.push(`Tip: break the exercise into smaller pieces — do just the first step today`)
  }

  // Review: find a topic due for review
  const overdue = state.history
    .filter(r => r.nextReviewDate <= today && r.topicIdx !== topicIdx)
    .sort((a, b) => a.confidence - b.confidence || a.nextReviewDate.localeCompare(b.nextReviewDate))

  let reviewItem: ReviewItem | null = null
  if (overdue.length > 0) {
    const record = overdue[0]
    const topic = REACT_CURRICULUM[record.topicIdx]
    if (topic) {
      reviewItem = {
        topic,
        topicIdx: record.topicIdx,
        completedDate: record.completedDate,
        confidence: record.confidence,
        focusTip: focusTip(record.confidence, topic),
      }
    }
  }

  return {
    date: today,
    currentTopic,
    topicIdx,
    reviewItem,
    notes,
    progress: { done: state.history.length, total: REACT_CURRICULUM.length },
    alreadyCompletedToday,
  }
}

// ── Completion logging ────────────────────────────────────────────────────────

export function logTopicComplete(
  state: ReactState,
  topicIdx: number,
  confidence: Confidence,
  today: string,
): ReactState {
  const existingIdx = state.history.findIndex(r => r.topicIdx === topicIdx)
  const record: TopicRecord = {
    topicIdx,
    completedDate: today,
    confidence,
    nextReviewDate: nextReviewDate(confidence, today),
  }

  const newHistory = existingIdx >= 0
    ? state.history.map((r, i) => i === existingIdx ? record : r)
    : [...state.history, record]

  // Only advance if this is the current topic
  const newTopicIdx = topicIdx === state.topicIdx
    ? Math.min(state.topicIdx + 1, REACT_CURRICULUM.length - 1)
    : state.topicIdx

  return {
    topicIdx: newTopicIdx,
    history: newHistory,
    lastSessionDate: today,
    consecutiveSkips: 0,
  }
}

export function getCurrentReactTopicTitle(userId: string): string {
  try {
    const raw = localStorage.getItem(`react_session_${userId}`)
    const state: ReactState = raw ? JSON.parse(raw) : getDefaultState()
    const idx = Math.min(state.topicIdx, REACT_CURRICULUM.length - 1)
    return REACT_CURRICULUM[idx].title
  } catch {
    return REACT_CURRICULUM[0].title
  }
}

export function logReviewOnly(
  state: ReactState,
  reviewTopicIdx: number,
  confidence: Confidence,
  today: string,
): ReactState {
  const existingIdx = state.history.findIndex(r => r.topicIdx === reviewTopicIdx)
  const record: TopicRecord = {
    topicIdx: reviewTopicIdx,
    completedDate: today,
    confidence,
    nextReviewDate: nextReviewDate(confidence, today),
  }
  const newHistory = existingIdx >= 0
    ? state.history.map((r, i) => i === existingIdx ? record : r)
    : [...state.history, record]

  return { ...state, history: newHistory }
}
