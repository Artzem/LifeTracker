import { format as formatDate } from 'date-fns'

// ── Types ─────────────────────────────────────────────────────────────────────

export type TransactionType = 'income' | 'expense'

export interface Transaction {
  id: string
  type: TransactionType
  amount: number
  category: string
  date: string   // yyyy-MM-dd
  note: string
}

export interface FinanceGoal {
  id: string
  title: string
  emoji: string
  targetAmount: number
  currentAmount: number
  targetDate: string | null
  color: string
}

export interface RecurringTransaction {
  id: string
  type: TransactionType
  amount: number
  category: string
  note: string
  appliedMonths: string[]  // ['2026-06', '2026-07', ...]
}

// Separate per-event expense tracking that doesn't affect main totals
export type BucketCategory =
  | 'food' | 'transport' | 'lodging' | 'souvenirs' | 'supermarket' | 'attractions' | 'essentials' | 'other'

export interface BucketItem {
  id: string
  amount: number
  note: string
  date: string
  addedToTracker: boolean
  // Only set when manually reassigned from the Other group.
  // When absent the category is guessed from `note` at render time.
  category?: BucketCategory
}

export interface BudgetBucket {
  id: string
  name: string
  emoji: string
  color: string
  items: BucketItem[]
  createdAt: string
}

export interface FinanceData {
  transactions: Transaction[]
  goals: FinanceGoal[]
  recurring: RecurringTransaction[]
  buckets: BudgetBucket[]
  incomeCategories: FinanceCategory[]
  expenseCategories: FinanceCategory[]
  startingBalance: number
  startingBalanceDate: string | null
  // Bank balance for years after the original one, keyed by year ('2027').
  // The legacy pair above keeps seeding the year it was first set in.
  yearBalances?: Record<string, number>
  // Ids of removed recurring items. Kept so a sync merge can't bring one back
  // just because another device bumped its appliedMonths in the meantime.
  deletedRecurring?: string[]
  monthlyIncome: number
  budgets: Record<string, number>  // category → monthly limit
}

// ── Categories ────────────────────────────────────────────────────────────────

export interface FinanceCategory {
  value: string
  emoji: string
}

export const DEFAULT_INCOME_CATEGORIES: FinanceCategory[] = [
  { value: 'Work',        emoji: '💼' },
  { value: 'Gift',        emoji: '🎁' },
  { value: 'Selling',     emoji: '💰' },
  { value: 'Tasteocracy', emoji: '🍽️' },
]

export const DEFAULT_EXPENSE_CATEGORIES: FinanceCategory[] = [
  { value: 'Food',          emoji: '🍔' },
  { value: 'Subscriptions', emoji: '🔔' },
  { value: 'Car',           emoji: '🚗' },
  { value: 'Clothes/Care',  emoji: '👕' },
  { value: 'Work/Realtor',  emoji: '🏢' },
  { value: 'Spain',         emoji: '🇪🇸' },
  { value: 'ETC',           emoji: '📦' },
]

// Aliases kept for places not yet updated
export const INCOME_CATEGORIES = DEFAULT_INCOME_CATEGORIES
export const EXPENSE_CATEGORIES = DEFAULT_EXPENSE_CATEGORIES

export const GOAL_COLORS = [
  '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b',
  '#ef4444', '#ec4899', '#6366f1', '#14b8a6',
]

export function categoryEmoji(
  type: TransactionType,
  category: string,
  incomeCats: FinanceCategory[] = DEFAULT_INCOME_CATEGORIES,
  expenseCats: FinanceCategory[] = DEFAULT_EXPENSE_CATEGORIES,
): string {
  const list = type === 'income' ? incomeCats : expenseCats
  return list.find(c => c.value === category)?.emoji ?? (type === 'income' ? '💸' : '💳')
}

// ── Budget generation (50/30/20 adapted) ─────────────────────────────────────

export function generateBudgets(monthlyIncome: number): Record<string, number> {
  return {
    'Food':          Math.round(monthlyIncome * 0.15),
    'Subscriptions': Math.round(monthlyIncome * 0.05),
    'Car':           Math.round(monthlyIncome * 0.12),
    'Clothes/Care':  Math.round(monthlyIncome * 0.07),
    'ETC':           Math.round(monthlyIncome * 0.08),
  }
}

// ── Storage ───────────────────────────────────────────────────────────────────

function storageKey(userId: string): string {
  return `finance_${userId}`
}

const EMPTY: FinanceData = {
  transactions: [], goals: [], recurring: [], buckets: [],
  incomeCategories: DEFAULT_INCOME_CATEGORIES,
  expenseCategories: DEFAULT_EXPENSE_CATEGORIES,
  startingBalance: 0, startingBalanceDate: null,
  monthlyIncome: 0, budgets: {},
}

export function loadFinanceData(userId: string): FinanceData {
  try {
    const raw = localStorage.getItem(storageKey(userId))
    const p = raw ? JSON.parse(raw) : {}
    return {
      transactions:        p.transactions        ?? [],
      goals:               p.goals               ?? [],
      recurring:           p.recurring           ?? [],
      buckets:             p.buckets             ?? [],
      incomeCategories:    p.incomeCategories    ?? DEFAULT_INCOME_CATEGORIES,
      expenseCategories:   p.expenseCategories   ?? DEFAULT_EXPENSE_CATEGORIES,
      startingBalance:     p.startingBalance     ?? 0,
      startingBalanceDate: p.startingBalanceDate ?? null,
      monthlyIncome:       p.monthlyIncome       ?? 0,
      budgets:             p.budgets             ?? {},
      yearBalances:        p.yearBalances        ?? {},
      deletedRecurring:    p.deletedRecurring    ?? [],
    }
  } catch {
    return { ...EMPTY }
  }
}

export function saveFinanceData(userId: string, data: FinanceData): void {
  localStorage.setItem(storageKey(userId), JSON.stringify(data))
}

function uid(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

// ── Transactions ──────────────────────────────────────────────────────────────

export function addTransaction(data: FinanceData, tx: Omit<Transaction, 'id'>): FinanceData {
  return { ...data, transactions: [{ ...tx, id: uid() }, ...data.transactions] }
}

export function addTransactions(data: FinanceData, txs: Omit<Transaction, 'id'>[]): FinanceData {
  const newTxs = txs.map(tx => ({ ...tx, id: uid() }))
  return { ...data, transactions: [...newTxs, ...data.transactions] }
}

export function deleteTransaction(data: FinanceData, id: string): FinanceData {
  return { ...data, transactions: data.transactions.filter(t => t.id !== id) }
}

export function editTransaction(data: FinanceData, id: string, patch: Partial<Omit<Transaction, 'id'>>): FinanceData {
  return { ...data, transactions: data.transactions.map(t => t.id === id ? { ...t, ...patch } : t) }
}

// ── Goals ─────────────────────────────────────────────────────────────────────

export function addGoal(data: FinanceData, goal: Omit<FinanceGoal, 'id'>): FinanceData {
  return { ...data, goals: [...data.goals, { ...goal, id: uid() }] }
}

export function updateGoal(data: FinanceData, id: string, patch: Partial<Omit<FinanceGoal, 'id'>>): FinanceData {
  return { ...data, goals: data.goals.map(g => g.id === id ? { ...g, ...patch } : g) }
}

export function deleteGoal(data: FinanceData, id: string): FinanceData {
  return { ...data, goals: data.goals.filter(g => g.id !== id) }
}

// ── Recurring transactions ────────────────────────────────────────────────────

export function addRecurring(data: FinanceData, r: Omit<RecurringTransaction, 'id' | 'appliedMonths'>): FinanceData {
  return { ...data, recurring: [...data.recurring, { ...r, id: uid(), appliedMonths: [] }] }
}

// Adds a recurring record (marking this month applied) AND the first transaction in one operation.
// Avoids the stale-closure bug of calling addRecurring + addTransaction separately.
export function addRecurringAndApply(
  data: FinanceData,
  r: Omit<RecurringTransaction, 'id' | 'appliedMonths'>,
  tx: Omit<Transaction, 'id'>,
): FinanceData {
  const currentMonth = monthKey(tx.date)
  const withRecurring = { ...data, recurring: [...data.recurring, { ...r, id: uid(), appliedMonths: [currentMonth] }] }
  return addTransaction(withRecurring, tx)
}

export function deleteRecurring(data: FinanceData, id: string): FinanceData {
  return {
    ...data,
    recurring: data.recurring.filter(r => r.id !== id),
    deletedRecurring: [...new Set([...(data.deletedRecurring ?? []), id])],
  }
}

export function editRecurring(data: FinanceData, id: string, patch: Partial<Omit<RecurringTransaction, 'id' | 'appliedMonths'>>): FinanceData {
  return { ...data, recurring: data.recurring.map(r => r.id === id ? { ...r, ...patch } : r) }
}

// Auto-apply all recurring transactions that haven't been applied for today's month.
// Returns the updated data (caller should persist if changed === true).
export function applyRecurring(data: FinanceData, today: string): { data: FinanceData; changed: boolean } {
  const currentMonth = monthKey(today)
  const firstOfMonth = currentMonth + '-01'
  let next = data
  let changed = false

  const removed = new Set(data.deletedRecurring ?? [])
  for (const r of data.recurring) {
    if (!removed.has(r.id) && !r.appliedMonths.includes(currentMonth)) {
      next = addTransaction(next, {
        type: r.type, amount: r.amount, category: r.category,
        date: firstOfMonth, note: r.note || '',
      })
      next = {
        ...next,
        recurring: next.recurring.map(rec =>
          rec.id === r.id
            ? { ...rec, appliedMonths: [...rec.appliedMonths, currentMonth] }
            : rec
        ),
      }
      changed = true
    }
  }

  return { data: next, changed }
}

// ── Buckets (trip/event expense tracking, separate from main totals) ──────────

export const BUCKET_CATEGORIES: { key: BucketCategory; label: string; emoji: string }[] = [
  { key: 'food',        label: 'Food',                  emoji: '🍽️' },
  { key: 'transport',   label: 'Transportation',        emoji: '🚇' },
  { key: 'lodging',     label: 'Hotels / Hostels',      emoji: '🏨' },
  { key: 'souvenirs',   label: 'Souvenirs & Gifts',     emoji: '🎁' },
  { key: 'supermarket', label: 'Supermarket',           emoji: '🛒' },
  { key: 'attractions', label: 'Attractions & Activities', emoji: '🎟️' },
  { key: 'essentials',  label: 'Essentials',           emoji: '🧾' },
  { key: 'other',       label: 'Other',                 emoji: '❓' },
]

// People you buy gifts for. Add a name here and notes mentioning it group as gifts.
const GIFT_NAMES = ['masha']

// Keywords are matched as whole words against the note, never as substrings,
// so 'bar' can't swallow 'Barcelona'. Multi-word entries like 'red bull' are
// matched as phrases and outweigh single words when both hit.
const BUCKET_KEYWORDS: Record<Exclude<BucketCategory, 'other'>, string[]> = {
  food: [
    'restaurant', 'restaurante', 'cafe', 'café', 'coffee', 'lunch', 'dinner', 'breakfast',
    'brunch', 'tapas', 'pizza', 'burger', 'sushi', 'kebab', 'bar', 'bars', 'pub', 'beer',
    'beers', 'cerveza', 'cervezas', 'wine', 'vino', 'sangria', 'drink', 'drinks', 'cocktail',
    'bakery', 'panaderia', 'panadería', 'croissant', 'sandwich', 'bocadillo', 'comida',
    'almuerzo', 'cena', 'desayuno', 'churros', 'paella', 'gelato', 'dessert', 'postre',
    'takeout', 'delivery', 'food', 'meal', 'menu', 'menú', 'tacos', 'ramen', 'noodles',
    'pasta', 'steak', 'tea', 'juice', 'wings', 'fries', 'donut', 'donuts', 'bagel', 'poke',
    // Chains & food places
    'mcdonalds', 'starbucks', 'popeyes', 'popeye', 'kfc', 'chipotle', 'subway', 'wendys',
    'burger king', 'taco bell', 'dominos', 'papa johns', 'chick fil a', 'chickfila',
    'dunkin', 'panera', 'shake shack', 'five guys', 'raising canes', 'canes', 'culvers',
    'caribou', 'jimmy johns', 'qdoba', 'cava', 'sweetgreen', 'wingstop', 'buffalo wild wings',
    'olive garden', 'ihop', 'dennys', 'applebees', 'chilis', 'in n out', 'whataburger',
    'glovo', 'ubereats', 'uber eats', 'doordash', 'grubhub', 'deliveroo', 'just eat',
    'telepizza', 'goiko', 'montaditos', 'rodilla', 'vips', 'nandos', 'tim hortons', 'wok',
  ],
  transport: [
    'train', 'trains', 'metro', 'bus', 'tram', 'taxi', 'uber', 'lyft', 'cabify',
    'bolt', 'flight', 'flights', 'plane', 'airfare', 'airline', 'airport', 'renfe',
    'cercanias', 'cercanías', 'ave', 'transit', 'transport', 'transportation', 'fare',
    'fares', 'pass', 'metro pass', 'metrocard', 'gas', 'gasoline', 'petrol', 'parking',
    'toll', 'tolls', 'bike', 'scooter', 'ferry', 'shuttle', 'ryanair', 'iberia', 'vueling',
    'blablacar', 'abono', 'billete', 'bolt ride', 'car rental', 'rental car',
  ],
  lodging: [
    'hotel', 'hotels', 'hostel', 'hostels', 'hostal', 'albergue', 'airbnb', 'booking com',
    'hostelworld', 'motel', 'lodging', 'accommodation', 'guesthouse', 'guest house',
    'pension', 'pensión', 'resort', 'vrbo',
  ],
  souvenirs: [
    ...GIFT_NAMES,
    'souvenir', 'souvenirs', 'souvenier', 'sovenir', 'suvenir', 'souveneir', 'sovenour',
    'gift', 'gifts', 'present', 'presents', 'regalo', 'regalos', 'magnet', 'magnets',
    'postcard', 'postcards', 'keychain', 'llavero', 'tshirt', 'shirt', 'hoodie', 'merch',
    'memento', 'trinket', 'recuerdo', 'recuerdos', 'craft', 'artesania', 'artesanía',
  ],
  supermarket: [
    'supermarket', 'supermercado', 'grocery', 'groceries', 'mercadona', 'carrefour', 'lidl',
    'aldi', 'dia', 'alcampo', 'mercado', 'market', 'snack', 'snacks', 'chips', 'water',
    'agua', 'soda', 'toiletries', 'hygiene', 'shampoo', 'soap', 'toothpaste', 'deodorant',
    'razor', 'pharmacy', 'farmacia', 'medicine', 'meds', 'sunscreen', 'laundry', 'detergent',
    'tissues', 'walmart', 'target', 'cvs', 'walgreens', 'costco', 'convenience', 'store',
    '7 eleven', 'seven eleven', 'umbrella',
    // Drinks bought at a store rather than a restaurant
    'redbull', 'red bull', 'monster', 'gatorade', 'powerade', 'coke', 'cola', 'pepsi',
    'sprite', 'fanta', 'energy drink', 'bottled water',
  ],
  attractions: [
    'museum', 'museo', 'tour', 'tours', 'entrada', 'entradas', 'ticket', 'tickets', 'entry',
    'admission', 'palace', 'palacio', 'castle', 'cathedral', 'catedral', 'park', 'zoo',
    'aquarium', 'concert', 'show', 'theatre', 'theater', 'cinema', 'movie', 'movies', 'match',
    'futbol', 'fútbol', 'soccer', 'stadium', 'estadio', 'bernabeu', 'bernabéu', 'prado',
    'flamenco', 'nightclub', 'excursion', 'hike', 'lesson', 'class', 'spa', 'activity',
    // Sports & fitness
    'gym', 'fitness', 'basicfit', 'basic fit', 'altafit', 'anytime fitness', 'membership',
    'workout', 'padel', 'paddle', 'tennis', 'golf', 'bowling', 'karting', 'escape room',
    'yoga', 'pilates', 'crossfit', 'climbing', 'ski', 'surf', 'kayak', 'sauna', 'massage',
  ],
  essentials: [
    // Phone & tech
    'esim', 'e sim', 'sim', 'sim card', 'data plan', 'phone plan', 'topup', 'top up',
    'recarga', 'airalo', 'holafly', 'vodafone', 'movistar', 'yoigo', 'lycamobile',
    'charger', 'adapter', 'cable', 'battery', 'powerbank', 'power bank', 'headphones',
    // School
    'school', 'book', 'books', 'textbook', 'textbooks', 'libro', 'libros', 'notebook',
    'notebooks', 'supplies', 'stationery', 'pen', 'pens', 'pencil', 'folder', 'binder',
    'backpack', 'mochila', 'printing', 'printer', 'fotocopias', 'copies', 'tuition',
    'matricula', 'matrícula', 'enrollment', 'student card', 'laptop',
    // Paperwork & fees
    'visa', 'passport', 'pasaporte', 'insurance', 'seguro', 'nie', 'empadronamiento',
    'atm', 'atm fee', 'bank fee', 'comision', 'comisión', 'deposit', 'fianza',
    // Living basics
    'towel', 'towels', 'bedding', 'sheets', 'hangers', 'pillow', 'blanket',
  ],
}

// Score = matched keywords, weighted by word count so 'red bull' beats a lone
// 'bull'. Ties break on the order of BUCKET_CATEGORIES.
export function guessBucketCategory(note: string): BucketCategory {
  const text = ` ${(note ?? '').toLowerCase().replace(/[^a-záéíóúüñ0-9]+/gi, ' ').trim()} `
  if (text.trim() === '') return 'other'

  let best: BucketCategory = 'other'
  let bestScore = 0
  for (const { key } of BUCKET_CATEGORIES) {
    if (key === 'other') continue
    let score = 0
    for (const kw of BUCKET_KEYWORDS[key]) {
      if (text.includes(` ${kw} `)) score += kw.split(' ').length
    }
    if (score > bestScore) { bestScore = score; best = key }
  }
  return best
}

// Manual override if one was set, otherwise guess from the note.
export function bucketCategoryOf(item: BucketItem): BucketCategory {
  return item.category ?? guessBucketCategory(item.note)
}

export function addBucket(data: FinanceData, bucket: Omit<BudgetBucket, 'id' | 'items' | 'createdAt'>): FinanceData {
  // Local date: it decides which year the trip is listed under.
  const newBucket: BudgetBucket = { ...bucket, id: uid(), items: [], createdAt: formatDate(new Date(), 'yyyy-MM-dd') }
  return { ...data, buckets: [...(data.buckets ?? []), newBucket] }
}

export function deleteBucket(data: FinanceData, id: string): FinanceData {
  return { ...data, buckets: (data.buckets ?? []).filter(b => b.id !== id) }
}

export function updateBucket(data: FinanceData, id: string, patch: Partial<Pick<BudgetBucket, 'name' | 'emoji' | 'color'>>): FinanceData {
  return { ...data, buckets: (data.buckets ?? []).map(b => b.id === id ? { ...b, ...patch } : b) }
}

export function addBucketItem(data: FinanceData, bucketId: string, item: Omit<BucketItem, 'id' | 'addedToTracker'>): FinanceData {
  return {
    ...data,
    buckets: (data.buckets ?? []).map(b =>
      b.id === bucketId
        ? { ...b, items: [{ ...item, id: uid(), addedToTracker: false }, ...b.items] }
        : b
    ),
  }
}

export function deleteBucketItem(data: FinanceData, bucketId: string, itemId: string): FinanceData {
  return {
    ...data,
    buckets: (data.buckets ?? []).map(b =>
      b.id === bucketId ? { ...b, items: b.items.filter(i => i.id !== itemId) } : b
    ),
  }
}

export function markBucketItemAdded(data: FinanceData, bucketId: string, itemId: string): FinanceData {
  return {
    ...data,
    buckets: (data.buckets ?? []).map(b =>
      b.id === bucketId
        ? { ...b, items: b.items.map(i => i.id === itemId ? { ...i, addedToTracker: true } : i) }
        : b
    ),
  }
}

export function setBucketItemCategory(
  data: FinanceData, bucketId: string, itemId: string, category: BucketCategory
): FinanceData {
  return {
    ...data,
    buckets: (data.buckets ?? []).map(b =>
      b.id === bucketId
        ? { ...b, items: b.items.map(i => i.id === itemId ? { ...i, category } : i) }
        : b
    ),
  }
}

// ── User-defined categories ───────────────────────────────────────────────────

export function addFinanceCategory(data: FinanceData, type: TransactionType, cat: FinanceCategory): FinanceData {
  const key = type === 'income' ? 'incomeCategories' : 'expenseCategories'
  if (data[key].some(c => c.value.toLowerCase() === cat.value.toLowerCase())) return data
  return { ...data, [key]: [...data[key], cat] }
}

export function removeFinanceCategory(data: FinanceData, type: TransactionType, value: string): FinanceData {
  const key = type === 'income' ? 'incomeCategories' : 'expenseCategories'
  return { ...data, [key]: data[key].filter(c => c.value !== value) }
}

// ── Setup ─────────────────────────────────────────────────────────────────────

export function setStartingBalance(data: FinanceData, amount: number, date: string): FinanceData {
  // Setting a new year's balance must not overwrite an earlier year's.
  if (data.startingBalanceDate && data.startingBalanceDate.slice(0, 4) !== date.slice(0, 4)) {
    return { ...data, yearBalances: { ...(data.yearBalances ?? {}), [date.slice(0, 4)]: amount } }
  }
  return { ...data, startingBalance: amount, startingBalanceDate: date }
}

export function setMonthlyIncome(data: FinanceData, income: number): FinanceData {
  return { ...data, monthlyIncome: income, budgets: generateBudgets(income) }
}

// ── Aggregation ───────────────────────────────────────────────────────────────

export function monthKey(date: string): string {
  return date.slice(0, 7)
}

export function currentBalance(data: FinanceData): number {
  const income  = data.transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const expense = data.transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  return data.startingBalance + income - expense
}

export function monthlyTotals(transactions: Transaction[], month: string) {
  const relevant = transactions.filter(t => monthKey(t.date) === month)
  const income  = relevant.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const expense = relevant.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  return { income, expense, net: income - expense, transactions: relevant }
}

export function allTimeTotals(transactions: Transaction[]) {
  const income  = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const expense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  return { income, expense, balance: income - expense }
}

export function spendingByCategory(transactions: Transaction[], month: string) {
  const expenses = transactions.filter(t => t.type === 'expense' && monthKey(t.date) === month)
  const map: Record<string, number> = {}
  expenses.forEach(t => { map[t.category] = (map[t.category] ?? 0) + t.amount })
  return Object.entries(map).sort((a, b) => b[1] - a[1]).map(([category, amount]) => ({ category, amount }))
}

export function incomeByCategory(transactions: Transaction[], month: string) {
  const income = transactions.filter(t => t.type === 'income' && monthKey(t.date) === month)
  const map: Record<string, number> = {}
  income.forEach(t => { map[t.category] = (map[t.category] ?? 0) + t.amount })
  return Object.entries(map).sort((a, b) => b[1] - a[1]).map(([category, amount]) => ({ category, amount }))
}

export function last6MonthsData(transactions: Transaction[], now: Date = new Date()) {
  const months: string[] = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }
  return months.map(m => {
    const { income, expense } = monthlyTotals(transactions, m)
    const net = income - expense
    // Use local date constructor (not ISO string) to avoid UTC timezone shift
    const [y, mo] = m.split('-').map(Number)
    const label = new Date(y, mo - 1, 1).toLocaleString('default', { month: 'short' })
    return { month: label, income, expense, net }
  })
}

export function fmt(amount: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(amount)
}

export function fmtDecimal(amount: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
    Number.isFinite(amount) ? amount : 0
  )
}

// A record whose date was left blank or arrived malformed must never take a
// page down: date-fns format() throws on an invalid date, and one bad record
// used to make Finance unopenable (so the record could not be fixed either).
// Noon keeps yyyy-MM-dd strings on their own calendar day in every timezone.
export function fmtDay(date: string | null | undefined, pattern = 'MMM d, yyyy'): string {
  if (!date) return 'No date'
  const parsed = new Date(`${date}T12:00:00`)
  return Number.isNaN(parsed.getTime()) ? date : formatDate(parsed, pattern)
}

export function fmtMonth(monthKeyValue: string, pattern = 'MMMM yyyy'): string {
  if (!/^\d{4}-\d{2}$/.test(monthKeyValue)) return 'Undated'
  return fmtDay(`${monthKeyValue}-01`, pattern)
}

// Dates come from <input type="date">, which yields '' when cleared.
export function safeDay(date: string | null | undefined, fallback: string): string {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return fallback
  return Number.isNaN(new Date(`${date}T12:00:00`).getTime()) ? fallback : date
}
