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
    id: 'jsx-components',
    title: 'JSX & Components',
    type: 'concept',
    description: 'The foundation of React — JSX lets you write HTML-like syntax in JS, and components are reusable UI building blocks.',
    exercise: 'Create 3 functional components: Header, Main, Footer. Render them in App. Pass no props yet — just static JSX.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+jsx+components+tutorial+bro+code',
    resourceLabel: 'YouTube: JSX & Components',
    estimatedMinutes: 45,
  },
  {
    id: 'css-styles',
    title: 'CSS Styles in React',
    type: 'concept',
    description: 'Three ways to style in React: inline styles (object syntax), CSS modules, and className with external stylesheets.',
    exercise: 'Style your Header component 3 different ways: inline object, imported CSS file, and a conditional className.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+css+styles+styling+tutorial',
    resourceLabel: 'YouTube: CSS Styles in React',
    estimatedMinutes: 40,
  },
  {
    id: 'props',
    title: 'Props',
    type: 'concept',
    description: 'Props pass data from parent to child components. They are read-only — a child cannot modify its own props.',
    exercise: 'Create a Card component that accepts name, age, and img props. Render 3 cards with different data from App.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+props+tutorial+beginners',
    resourceLabel: 'YouTube: Props in React',
    estimatedMinutes: 45,
  },
  {
    id: 'conditional-rendering',
    title: 'Conditional Rendering',
    type: 'concept',
    description: 'Render different JSX based on conditions using ternary operators, && short-circuit, or if/else before the return.',
    exercise: 'Build a UserGreeting component: show "Welcome back!" if isLoggedIn=true, else show a Login button. Toggle it with a button.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+conditional+rendering+tutorial',
    resourceLabel: 'YouTube: Conditional Rendering',
    estimatedMinutes: 40,
  },
  {
    id: 'render-lists',
    title: 'Render Lists',
    type: 'concept',
    description: 'Use .map() to transform an array into JSX elements. Always provide a unique key prop to list items.',
    exercise: 'Create a FruitList component that maps over an array of fruits and renders a styled <li> for each. Add a remove button.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+render+lists+map+key+tutorial',
    resourceLabel: 'YouTube: Render Lists',
    estimatedMinutes: 40,
  },
  {
    id: 'click-events',
    title: 'Click Events',
    type: 'concept',
    description: 'Handle user interactions with onClick. Pass event handlers as props, and understand the difference between calling and referencing a function.',
    exercise: 'Build a button that logs different messages: one handler defined inline, one defined separately, one that receives the event object.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+click+events+event+handlers+tutorial',
    resourceLabel: 'YouTube: Click Events',
    estimatedMinutes: 35,
  },
  {
    id: 'usestate',
    title: 'useState() Hook',
    type: 'concept',
    description: 'useState lets functional components hold and update local state. Every state change triggers a re-render.',
    exercise: 'Build a counter with +/- buttons and a reset. Then build a toggle that shows/hides a paragraph. Two separate useState calls.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+useState+hook+tutorial+beginners',
    resourceLabel: 'YouTube: useState Hook',
    estimatedMinutes: 50,
  },
  {
    id: 'onchange',
    title: 'onChange Event Handler',
    type: 'concept',
    description: 'Controlled inputs bind an input element\'s value to state via onChange. React "controls" the input — not the DOM.',
    exercise: 'Build a form with a text input and a select dropdown. Display a live preview of what the user types below the input.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+onChange+event+handler+controlled+inputs',
    resourceLabel: 'YouTube: onChange Handler',
    estimatedMinutes: 40,
  },
  {
    id: 'color-picker-app',
    title: 'Project: Color Picker App',
    type: 'project',
    description: 'Combine useState + onChange to build a live color picker. The background or a preview box changes as the user picks a color.',
    exercise: 'Build a color picker: <input type="color"> controls state, which sets the background-color of a large preview div. Show the hex value as text.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+color+picker+app+project+useState',
    resourceLabel: 'YouTube: Color Picker App',
    estimatedMinutes: 60,
  },
  {
    id: 'updater-functions',
    title: 'Updater Functions',
    type: 'concept',
    description: 'When new state depends on old state, use the functional form of setState: setCount(prev => prev + 1). This ensures correctness in async batching.',
    exercise: 'Build a counter where clicking fast shouldn\'t lose updates. Compare setCount(count+1) called 3 times vs setCount(c => c+1) called 3 times.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+useState+updater+function+prev+state',
    resourceLabel: 'YouTube: Updater Functions',
    estimatedMinutes: 35,
  },
  {
    id: 'update-objects',
    title: 'Update Objects in State',
    type: 'concept',
    description: 'Never mutate state directly. Spread the object and override just the changed property: setState({...prev, key: newValue}).',
    exercise: 'Store a user object {name, age, email} in state. Build 3 inputs that each update only their field without overwriting the others.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+update+objects+in+state+spread+operator',
    resourceLabel: 'YouTube: Update Objects in State',
    estimatedMinutes: 40,
  },
  {
    id: 'update-arrays',
    title: 'Update Arrays in State',
    type: 'concept',
    description: 'Use spread, filter, and map to create new arrays — never push/splice on state arrays directly.',
    exercise: 'Build a list where you can: add an item (spread + new item), remove by index (filter), and clear all. Each operation creates a new array.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+update+arrays+in+state+tutorial',
    resourceLabel: 'YouTube: Update Arrays in State',
    estimatedMinutes: 45,
  },
  {
    id: 'update-array-of-objects',
    title: 'Update Array of Objects in State',
    type: 'concept',
    description: 'Combine array and object update patterns: use .map() to find the target object and spread its changes.',
    exercise: 'Store [{id, name, done}] tasks in state. Build a list where clicking a task toggles its done field without touching others.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+update+array+of+objects+state+map',
    resourceLabel: 'YouTube: Array of Objects in State',
    estimatedMinutes: 45,
  },
  {
    id: 'todo-list-app',
    title: 'Project: To-Do List App',
    type: 'project',
    description: 'The classic React project. Combines arrays in state, controlled inputs, rendering lists, and click events into one cohesive app.',
    exercise: 'Build a full to-do list: add tasks (controlled input), display list (map), toggle done (update array of objects), delete task (filter). Style with CSS.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+todo+list+app+project+useState',
    resourceLabel: 'YouTube: To-Do List App',
    estimatedMinutes: 90,
  },
  {
    id: 'useeffect',
    title: 'useEffect() Hook',
    type: 'concept',
    description: 'Run side effects after renders: data fetching, subscriptions, DOM manipulation. Control when it runs with the dependency array.',
    exercise: 'Build a component that: 1) logs on every render (no deps), 2) fetches a joke from an API once (empty deps []), 3) re-fetches when a category changes ([category]).',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+useEffect+hook+tutorial+dependency+array',
    resourceLabel: 'YouTube: useEffect Hook',
    estimatedMinutes: 60,
  },
  {
    id: 'digital-clock-app',
    title: 'Project: Digital Clock App',
    type: 'project',
    description: 'Apply useEffect to set up a real-time interval and clean it up on unmount. Classic demonstration of the cleanup function.',
    exercise: 'Build a digital clock: useEffect sets an interval with setInterval(fn, 1000), updates time state, and returns a cleanup that calls clearInterval.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+digital+clock+app+useEffect+setInterval',
    resourceLabel: 'YouTube: Digital Clock App',
    estimatedMinutes: 60,
  },
  {
    id: 'usecontext',
    title: 'useContext() Hook',
    type: 'concept',
    description: 'Share state across the component tree without prop drilling. Create a Context, wrap a Provider, consume with useContext.',
    exercise: 'Build a theme toggle (light/dark). Store theme in Context. A ThemeProvider wraps the app. Any nested component reads and toggles the theme.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+useContext+hook+tutorial+prop+drilling',
    resourceLabel: 'YouTube: useContext Hook',
    estimatedMinutes: 55,
  },
  {
    id: 'useref',
    title: 'useRef() Hook',
    type: 'concept',
    description: 'useRef gives direct DOM access and stores mutable values that don\'t trigger re-renders when changed.',
    exercise: 'Build two things: 1) an input that auto-focuses on mount (ref.current.focus()), 2) a stopwatch that tracks an interval ID in a ref so it doesn\'t trigger re-renders.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+useRef+hook+tutorial+DOM+access',
    resourceLabel: 'YouTube: useRef Hook',
    estimatedMinutes: 50,
  },
  {
    id: 'stopwatch-app',
    title: 'Project: Stopwatch App',
    type: 'project',
    description: 'Combine useRef + useState + useEffect to build a real stopwatch with start, stop, and reset. The interval ID lives in a ref.',
    exercise: 'Build a stopwatch: time in state (re-renders display), intervalId in a ref (no re-render). Start sets the interval, Stop clears it, Reset zeros the state.',
    resourceUrl: 'https://www.youtube.com/results?search_query=react+stopwatch+app+useRef+useState+project',
    resourceLabel: 'YouTube: Stopwatch App',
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
