import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'

const temp = await mkdtemp(join(tmpdir(), 'lifetracker-habits-'))
try {
  const output = join(temp, 'habits.mjs')
  await build({ stdin: { contents: `export * from './src/utils/habits'; export * from './src/utils/taskMetadata';`, resolveDir: process.cwd(), loader: 'ts' }, outfile: output, bundle: true, platform: 'node', format: 'esm', alias: { '@': resolve('src') } })
  const H = await import(pathToFileURL(output))
  const { defaultHabits, toggleItem, currentStreak, bestStreak, dayOf, dayKeyIn, shiftDay, addItem, updateItem, deleteItem, addCategory, updateCategory, deleteCategory, normalizeHabits, matchesTaskGroup, DEFAULT_CLASSES } = H

  const check = (data, cat, items, day) => items.reduce((d, item) => toggleItem(d, cat, item, day), data)
  const SPANISH = ['duolingo', 'language-transfer', 'conversation']
  let data = defaultHabits('America/Chicago')
  assert.deepEqual(data.categories.map(c => c.name), ['Spanish', 'AI Development'])
  assert.equal(data.categories[0].items.length, 3)

  // Spanish counts only when all three are checked.
  data = check(data, 'spanish', ['duolingo', 'language-transfer'], '2026-10-20')
  assert.equal(dayOf(data, 'spanish', '2026-10-20').done, false)
  assert.equal(currentStreak(data, 'spanish', '2026-10-20'), 0)
  data = check(data, 'spanish', ['conversation'], '2026-10-20')
  assert.equal(dayOf(data, 'spanish', '2026-10-20').done, true)
  assert.equal(currentStreak(data, 'spanish', '2026-10-20'), 1)

  // Toggling the same item twice in a day never double counts.
  const again = toggleItem(toggleItem(data, 'spanish', 'conversation', '2026-10-20'), 'spanish', 'conversation', '2026-10-20')
  assert.equal(currentStreak(again, 'spanish', '2026-10-20'), 1)

  // AI Development: one checkbox completes it; streaks are independent.
  data = check(data, 'ai-dev', ['ai-lesson'], '2026-10-21')
  assert.equal(currentStreak(data, 'ai-dev', '2026-10-21'), 1)
  assert.equal(currentStreak(data, 'spanish', '2026-10-21'), 1, 'today still open: yesterday\'s Spanish streak holds')

  // Next day: fresh checklist, history kept.
  data = check(data, 'spanish', SPANISH, '2026-10-21')
  assert.equal(currentStreak(data, 'spanish', '2026-10-21'), 2)
  assert.deepEqual(dayOf(data, 'spanish', '2026-10-22').checked, [], 'a new day starts unchecked')
  assert.equal(currentStreak(data, 'spanish', '2026-10-22'), 2, 'an unfinished today does not reset the streak')
  assert.equal(dayOf(data, 'spanish', '2026-10-20').done, true, 'previous days stay recorded')

  // Unchecking today drops today but leaves earlier days.
  const unchecked = toggleItem(data, 'spanish', 'duolingo', '2026-10-21')
  assert.equal(dayOf(unchecked, 'spanish', '2026-10-21').done, false)
  assert.equal(currentStreak(unchecked, 'spanish', '2026-10-21'), 1)

  // A missed day breaks the streak; the next completed day starts at 1.
  assert.equal(currentStreak(data, 'spanish', '2026-10-23'), 0, '10/22 ended incomplete')
  data = check(data, 'spanish', SPANISH, '2026-10-23')
  assert.equal(currentStreak(data, 'spanish', '2026-10-23'), 1)
  assert.equal(bestStreak(data, 'spanish'), 2)

  // Custom categories: add, rename, items, required flag, delete.
  data = addCategory(data, 'Gym')
  const gym = data.categories.at(-1).id
  data = updateCategory(data, gym, { name: 'Gym & Run' }, '2026-10-23')
  assert.equal(data.categories.at(-1).name, 'Gym & Run')
  data = addItem(data, gym, 'Lift', '2026-10-23')
  data = addItem(data, gym, 'Stretch', '2026-10-23')
  const [lift, stretch] = data.categories.at(-1).items.map(i => i.id)
  data = updateItem(data, gym, stretch, { required: false }, '2026-10-23')
  data = toggleItem(data, gym, lift, '2026-10-23')
  assert.equal(dayOf(data, gym, '2026-10-23').done, true, 'optional items are not needed')
  data = addItem(data, gym, 'Run 2 miles', '2026-10-23')
  assert.equal(dayOf(data, gym, '2026-10-23').done, false, 'a new required item reopens today')
  const run = data.categories.at(-1).items.at(-1).id
  data = deleteItem(data, gym, run, '2026-10-23')
  assert.equal(dayOf(data, gym, '2026-10-23').done, true, 'removing it completes today again')
  assert.equal(currentStreak(data, 'spanish', '2026-10-23'), 1, 'other categories are untouched')
  data = deleteCategory(data, gym)
  assert.equal(data.log[gym], undefined)
  assert.equal(data.categories.length, 2)

  // Editing a checklist never rewrites past days.
  const edited = addItem(data, 'spanish', 'Read 1 article', '2026-10-24')
  assert.equal(dayOf(edited, 'spanish', '2026-10-23').done, true)

  // Timezone: the same instant is a different day in Chicago and Madrid.
  const instant = new Date('2026-10-24T03:30:00Z')
  assert.equal(dayKeyIn('America/Chicago', instant), '2026-10-23')
  assert.equal(dayKeyIn('Europe/Madrid', instant), '2026-10-24')
  assert.equal(shiftDay('2026-03-01', -1), '2026-02-28')
  assert.equal(shiftDay('2026-11-01', 1), '2026-11-02', 'DST change does not skip a day')

  // Persistence round trip through JSON (what user_kv stores).
  assert.deepEqual(normalizeHabits(JSON.parse(JSON.stringify(data))), data)
  assert.equal(normalizeHabits(null), null)

  // Task filter: Academic vs Personal (everything else).
  const base = { id: 't', user_id: 'u', title: 'x', description: null, status: 'todo', priority: 'low', due_date: null, is_recurring: false, recurrence_pattern: null, position: 0, completed_at: null, created_at: '', updated_at: '' }
  const tasks = [{ ...base, id: 'a', category: 'academic', class_id: 'madr3012' }, { ...base, id: 'b', category: 'academic' }, { ...base, id: 'w', category: 'work' }, { ...base, id: 'p', category: 'personal' }, { ...base, id: 'o' }]
  const ids = group => tasks.filter(t => matchesTaskGroup(t, group, DEFAULT_CLASSES)).map(t => t.id)
  assert.deepEqual(ids('academic'), ['a', 'b'], 'academic shows every class together')
  assert.deepEqual(ids('personal'), ['w', 'p', 'o'])
  assert.deepEqual(ids('all'), ['a', 'b', 'w', 'p', 'o'])

  console.log('habits regression: ok')
} finally {
  await rm(temp, { recursive: true, force: true })
}
