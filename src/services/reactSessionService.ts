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
  // ── CSS Intro (W3Schools) ────────────────────────────────────────────────────
  {
    id: 'css-borders',
    title: 'CSS Borders',
    type: 'concept',
    description: 'border-style, border-width, border-color, border-radius, and shorthand.',
    exercise: 'Create a div with 4 different border styles. Add a rounded border using border-radius.',
    resourceUrl: 'https://www.w3schools.com/css/css_border.asp',
    resourceLabel: 'W3Schools: CSS Borders',
    estimatedMinutes: 20,
  },
  {
    id: 'css-margins',
    title: 'CSS Margins',
    type: 'concept',
    description: 'margin shorthand, auto centering, and margin collapse between elements.',
    exercise: 'Center a div with margin: auto. Observe margin collapse between two stacked paragraphs.',
    resourceUrl: 'https://www.w3schools.com/css/css_margin.asp',
    resourceLabel: 'W3Schools: CSS Margins',
    estimatedMinutes: 20,
  },
  {
    id: 'css-padding',
    title: 'CSS Padding',
    type: 'concept',
    description: 'padding shorthand and how padding adds to the element\'s total size (box-sizing).',
    exercise: 'Add padding to a box. Then add box-sizing: border-box and observe the size difference.',
    resourceUrl: 'https://www.w3schools.com/css/css_padding.asp',
    resourceLabel: 'W3Schools: CSS Padding',
    estimatedMinutes: 20,
  },
  {
    id: 'css-height-width',
    title: 'CSS Height / Width',
    type: 'concept',
    description: 'Setting width/height with px, %, vw/vh, and min/max variants.',
    exercise: 'Create a div that is 50% wide with a min-width of 200px and a max-width of 600px.',
    resourceUrl: 'https://www.w3schools.com/css/css_dimension.asp',
    resourceLabel: 'W3Schools: CSS Height / Width',
    estimatedMinutes: 20,
  },
  {
    id: 'css-box-model',
    title: 'CSS Box Model',
    type: 'concept',
    description: 'Content → Padding → Border → Margin. The foundation of all CSS layout.',
    exercise: 'Use DevTools to inspect the box model of any element on a webpage. Label each layer.',
    resourceUrl: 'https://www.w3schools.com/css/css_boxmodel.asp',
    resourceLabel: 'W3Schools: CSS Box Model',
    estimatedMinutes: 20,
  },
  {
    id: 'css-outline',
    title: 'CSS Outline',
    type: 'concept',
    description: 'outline vs border — outline doesn\'t take up space and sits outside the border.',
    exercise: 'Style a focused input using outline. Then use outline-offset to push it away from the element.',
    resourceUrl: 'https://www.w3schools.com/css/css_outline.asp',
    resourceLabel: 'W3Schools: CSS Outline',
    estimatedMinutes: 20,
  },
  {
    id: 'css-text',
    title: 'CSS Text',
    type: 'concept',
    description: 'color, text-align, text-decoration, text-transform, letter-spacing, line-height.',
    exercise: 'Style a paragraph: center it, capitalize it, remove link underline, increase line-height to 1.8.',
    resourceUrl: 'https://www.w3schools.com/css/css_text.asp',
    resourceLabel: 'W3Schools: CSS Text',
    estimatedMinutes: 20,
  },
  {
    id: 'css-fonts',
    title: 'CSS Fonts',
    type: 'concept',
    description: 'font-family, font-size, font-weight, font-style, and importing Google Fonts.',
    exercise: 'Import a Google Font and apply it. Set a fallback font stack. Bold a heading.',
    resourceUrl: 'https://www.w3schools.com/css/css_font.asp',
    resourceLabel: 'W3Schools: CSS Fonts',
    estimatedMinutes: 20,
  },
  {
    id: 'css-icons',
    title: 'CSS Icons',
    type: 'concept',
    description: 'Adding icon libraries (Font Awesome, Bootstrap Icons) via CDN link.',
    exercise: 'Add Font Awesome via CDN. Display 3 icons and style them with color and font-size.',
    resourceUrl: 'https://www.w3schools.com/css/css_icons.asp',
    resourceLabel: 'W3Schools: CSS Icons',
    estimatedMinutes: 20,
  },
  {
    id: 'css-links',
    title: 'CSS Links',
    type: 'concept',
    description: 'Styling link states: :link, :visited, :hover, :active.',
    exercise: 'Style a nav link: no underline by default, color on hover, different color when visited.',
    resourceUrl: 'https://www.w3schools.com/css/css_link.asp',
    resourceLabel: 'W3Schools: CSS Links',
    estimatedMinutes: 20,
  },
  {
    id: 'css-lists',
    title: 'CSS Lists',
    type: 'concept',
    description: 'list-style-type, list-style-image, removing default bullet/number styles.',
    exercise: 'Create a nav menu from a <ul>: remove bullets, set list-style to none, make items horizontal.',
    resourceUrl: 'https://www.w3schools.com/css/css_list.asp',
    resourceLabel: 'W3Schools: CSS Lists',
    estimatedMinutes: 20,
  },
  {
    id: 'css-tables',
    title: 'CSS Tables',
    type: 'concept',
    description: 'border-collapse, zebra striping with :nth-child, hover highlights.',
    exercise: 'Style a table: collapse borders, add zebra stripes with :nth-child(even), hover row highlight.',
    resourceUrl: 'https://www.w3schools.com/css/css_table.asp',
    resourceLabel: 'W3Schools: CSS Tables',
    estimatedMinutes: 20,
  },
  {
    id: 'css-display',
    title: 'CSS Display',
    type: 'concept',
    description: 'block, inline, inline-block, none — and how each affects layout flow.',
    exercise: 'Make a <span> behave like a block. Hide an element with display:none vs visibility:hidden.',
    resourceUrl: 'https://www.w3schools.com/css/css_display_visibility.asp',
    resourceLabel: 'W3Schools: CSS Display',
    estimatedMinutes: 20,
  },
  {
    id: 'css-max-width',
    title: 'CSS Max-width',
    type: 'concept',
    description: 'Using max-width with margin: auto to create a centered responsive container.',
    exercise: 'Wrap page content in a div with max-width: 800px and margin: 0 auto. Resize the window.',
    resourceUrl: 'https://www.w3schools.com/css/css_max-width.asp',
    resourceLabel: 'W3Schools: CSS Max-width',
    estimatedMinutes: 20,
  },
  {
    id: 'css-position',
    title: 'CSS Position',
    type: 'concept',
    description: 'static, relative, absolute, fixed, sticky — and when to use each.',
    exercise: 'Create a sticky header with position: sticky. Overlay a badge on a card with position: absolute.',
    resourceUrl: 'https://www.w3schools.com/css/css_positioning.asp',
    resourceLabel: 'W3Schools: CSS Position',
    estimatedMinutes: 20,
  },
  {
    id: 'css-position-offsets',
    title: 'CSS Position Offsets',
    type: 'concept',
    description: 'top, right, bottom, left — how they move a positioned element.',
    exercise: 'Center an absolute element inside its relative parent using top/left 50% + transform.',
    resourceUrl: 'https://www.w3schools.com/css/css_positioning.asp',
    resourceLabel: 'W3Schools: CSS Position Offsets',
    estimatedMinutes: 20,
  },
  {
    id: 'css-zindex',
    title: 'CSS Z-index',
    type: 'concept',
    description: 'Stacking order for positioned elements. Higher z-index = on top.',
    exercise: 'Create 3 overlapping divs. Use z-index to control which appears on top.',
    resourceUrl: 'https://www.w3schools.com/css/css_z-index.asp',
    resourceLabel: 'W3Schools: CSS Z-index',
    estimatedMinutes: 20,
  },
  {
    id: 'css-overflow',
    title: 'CSS Overflow',
    type: 'concept',
    description: 'visible, hidden, scroll, auto — controlling what happens when content overflows.',
    exercise: 'Create a fixed-height div with long text. Compare overflow: hidden vs scroll vs auto.',
    resourceUrl: 'https://www.w3schools.com/css/css_overflow.asp',
    resourceLabel: 'W3Schools: CSS Overflow',
    estimatedMinutes: 20,
  },
  {
    id: 'css-float',
    title: 'CSS Float',
    type: 'concept',
    description: 'float left/right for wrapping text around images. clearfix for collapsed containers.',
    exercise: 'Float an image left inside a paragraph so text wraps around it. Fix the collapsed parent with clearfix.',
    resourceUrl: 'https://www.w3schools.com/css/css_float.asp',
    resourceLabel: 'W3Schools: CSS Float',
    estimatedMinutes: 20,
  },
  {
    id: 'css-inline-block',
    title: 'CSS Inline-block',
    type: 'concept',
    description: 'inline-block lets you set width/height while keeping elements on the same line.',
    exercise: 'Create a horizontal nav bar using display: inline-block on <li> elements.',
    resourceUrl: 'https://www.w3schools.com/css/css_inline-block.asp',
    resourceLabel: 'W3Schools: CSS Inline-block',
    estimatedMinutes: 20,
  },
  {
    id: 'css-align',
    title: 'CSS Align',
    type: 'concept',
    description: 'Centering elements: margin auto, text-align, line-height, flexbox shortcut.',
    exercise: 'Center a box both horizontally and vertically using 3 different methods.',
    resourceUrl: 'https://www.w3schools.com/css/css_align.asp',
    resourceLabel: 'W3Schools: CSS Align',
    estimatedMinutes: 20,
  },
  {
    id: 'css-combinators',
    title: 'CSS Combinators',
    type: 'concept',
    description: 'descendant ( ), child (>), adjacent sibling (+), general sibling (~) selectors.',
    exercise: 'Use each combinator to target specific elements without adding classes.',
    resourceUrl: 'https://www.w3schools.com/css/css_combinators.asp',
    resourceLabel: 'W3Schools: CSS Combinators',
    estimatedMinutes: 20,
  },
  {
    id: 'css-pseudo-classes',
    title: 'CSS Pseudo-classes',
    type: 'concept',
    description: ':hover, :focus, :first-child, :last-child, :nth-child(), :not() selectors.',
    exercise: 'Style a form: highlight focused inputs with :focus, style first/last list item differently.',
    resourceUrl: 'https://www.w3schools.com/css/css_pseudo_classes.asp',
    resourceLabel: 'W3Schools: CSS Pseudo-classes',
    estimatedMinutes: 20,
  },
  // ── React (Bro Code) ─────────────────────────────────────────────────────────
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
