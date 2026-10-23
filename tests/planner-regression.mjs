import assert from 'node:assert/strict'
import { mkdtemp, rm, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'

const temp = await mkdtemp(join(tmpdir(), 'lifetracker-tests-'))
try {
  const output = join(temp, 'planner.mjs')
  await build({ stdin: { contents: `export * from './src/utils/taskMetadata'; export * from './src/utils/monthlyPlanner'; export * from './src/utils/calendarLayout';`, resolveDir: process.cwd(), loader: 'ts' }, outfile: output, bundle: true, platform: 'node', format: 'esm', alias: { '@': resolve('src') } })
  const { encodeTask, decodeTask, planningRange, matchesPlanningPeriod, calendarSegments, taskColor, taskCategory, taskClass, matchesTaskFilters, DEFAULT_CLASSES, CATEGORIES, courseCodesIn, discoverClasses, unlabeledClassTasks } = await import(pathToFileURL(output))
  const base = { id: 'task-1', user_id: 'user-1', title: 'Research', description: null, status: 'todo', priority: 'high', due_date: '2026-10-18', is_recurring: false, recurrence_pattern: null, position: 0, completed_at: null, created_at: '', updated_at: '' }
  for (const pattern of [null, 'daily', 'category:react', 'template:Morning', 'planner:{"kind":"task","scope":"week","anchor":"2026-10-12"}']) {
    const task = { ...base, recurrence_pattern: pattern, category: 'academic', class_id: 'csci3081w', start_date: '2026-10-12', duration: 'week' }
    assert.deepEqual(decodeTask(encodeTask(task)), task, 'metadata must preserve existing planner and recurrence patterns')
  }
  assert.deepEqual(decodeTask(base), base, 'legacy records must remain unchanged')
  const legacyWeek = { ...base, due_date: null, recurrence_pattern: 'planner:{"kind":"task","scope":"week","anchor":"2026-10-14"}' }
  assert.deepEqual(planningRange(legacyWeek), { start: '2026-10-12', end: '2026-10-18' })
  assert.equal(matchesPlanningPeriod(legacyWeek, 'day', '2026-10-12'), true)
  assert.equal(matchesPlanningPeriod(legacyWeek, 'day', '2026-10-19'), false)
  const legacyMonth = { ...base, due_date: null, recurrence_pattern: 'planner:{"kind":"task","scope":"month","anchor":"2026-10-14"}' }
  assert.deepEqual(planningRange(legacyMonth), { start: '2026-10-01', end: '2026-10-31' })
  const custom = { ...base, start_date: '2026-09-29', due_date: '2026-11-03', duration: 'custom' }
  assert.equal(matchesPlanningPeriod(custom, 'month', '2026-10-12'), true, 'a task spanning the whole month must be included')
  assert.equal(matchesPlanningPeriod(custom, 'week', '2026-10-12'), true)
  const dates = ['2026-10-12','2026-10-13','2026-10-14','2026-10-15','2026-10-16','2026-10-17','2026-10-18']
  const segments = calendarSegments([custom], dates)
  assert.equal(segments.length, 1, 'a spanning task must be represented once per week')
  assert.deepEqual({ ...segments[0], task: undefined }, { task: undefined, start: 0, end: 6, lane: 0, continuesBefore: true, continuesAfter: true })
  const day = { ...base, id:'day', due_date:'2026-10-14' }
  const daySegment = calendarSegments([day], dates)[0]
  assert.equal(daySegment.start, 2); assert.equal(daySegment.end, 2)
  const mixed = calendarSegments([custom, day, { ...day, id:'next', due_date:'2026-10-15' }], dates)
  for (let i=0; i<mixed.length; i++) for (let j=i+1; j<mixed.length; j++) {
    if (mixed[i].lane === mixed[j].lane) assert.ok(mixed[i].end < mixed[j].start || mixed[j].end < mixed[i].start, 'bars in the same lane must not overlap')
  }
  assert.equal(calendarSegments([{...day,due_date:'2026-11-01'}], dates).length, 0)
  assert.equal(taskColor({...base,category:'academic',class_id:'madr3012'}, DEFAULT_CLASSES), '#f97316')
  assert.equal(taskColor({...base,category:'academic',class_id:'madr3012'}, DEFAULT_CLASSES.map(c=>({...c,archived:true}))), '#f97316', 'removing a class must preserve its historical color')
  assert.equal([{ ...custom, status:'done' }].filter(t=>matchesPlanningPeriod(t,'month','2026-10-12')).length, 1, 'completion history must count the task once')
  const legacyClass = { ...base, title: 'MADR 3012 Lecture', description: '10:00 - 11:00', is_academic: false }
  assert.equal(taskCategory(legacyClass), 'academic')
  assert.equal(taskClass({ ...legacyClass, title: 'CSCI 3081 Lecture' }, DEFAULT_CLASSES).id, 'csci3081w')
  assert.equal(taskClass({ ...legacyClass, title: 'CSCI 30810' }, DEFAULT_CLASSES), undefined)
  assert.equal(taskClass(legacyClass, DEFAULT_CLASSES).id, 'madr3012')
  assert.equal(matchesTaskFilters(legacyClass, 'academic', 'madr3012', DEFAULT_CLASSES), true)
  assert.equal(matchesTaskFilters(legacyClass, 'work', 'all', DEFAULT_CLASSES), false)
  assert.equal(taskColor(legacyClass, DEFAULT_CLASSES), '#f97316')
  assert.notEqual(taskColor(legacyClass, DEFAULT_CLASSES), taskColor({ ...legacyClass, title: 'SPAN 1001' }, DEFAULT_CLASSES))
  assert.equal(taskCategory({ ...legacyClass, category: 'personal' }), 'personal', 'explicit personal classification must remain personal')
  assert.equal(calendarSegments([legacyClass], dates).length, 1, 'timed schedule entries must appear in the calendar')
  // ── Classes named in task titles ──────────────────────────────────────────
  // The saved list holds one class, so planned tasks for the other two courses
  // had nothing to link to and fell back to Other.
  const savedClasses = [{ id: 'madr3012', name: 'MADR 3012', color: '#f97316' }]
  const planned = [
    { ...base, id: 'p1', title: '(MADR3012) Research Topic #1', category: 'other', due_date: '2026-10-14' },
    { ...base, id: 'p2', title: '(MADR4511W)', category: 'other', due_date: '2026-10-15' },
    { ...base, id: 'p3', title: '(MADR3801W)', category: 'other', due_date: '2026-10-16' },
  ]
  assert.deepEqual(courseCodesIn('(MADR4511W)'), [{ id: 'madr4511w', name: 'MADR 4511W' }])
  assert.deepEqual(courseCodesIn('(MADR3012) Research Topic #1'), [{ id: 'madr3012', name: 'MADR 3012' }])
  assert.deepEqual(courseCodesIn('CSCI 4511W midterm'), [{ id: 'csci4511w', name: 'CSCI 4511W' }])
  assert.deepEqual(courseCodesIn('Pay 2026 taxes'), [], 'ordinary wording must not become a class')
  assert.deepEqual(courseCodesIn('Buy AA 1500 batteries'), [], 'two-letter words must not become a class')
  assert.deepEqual(courseCodesIn('CSCI 30810'), [], 'a five-digit number is not a course number')

  const found = discoverClasses(planned, savedClasses)
  assert.deepEqual(found.map(c => c.name), ['MADR 3801W', 'MADR 4511W'], 'both missing classes must be offered')
  assert.ok(found.every(c => c.discovered), 'inferred classes are marked until saved')
  assert.notEqual(found[0].color, found[1].color, 'discovered classes need distinct colors')
  assert.deepEqual(discoverClasses(planned, [...savedClasses, ...found]).length, 0, 'saving them stops the discovery')
  assert.deepEqual(
    discoverClasses(planned, [...savedClasses, { id: 'madr4511w', name: 'MADR 4511W', color: '#000', archived: true }]).map(c => c.id),
    ['madr3801w'], 'a removed class must not come back')
  assert.deepEqual(discoverClasses([{ ...base, title: '(MADR4511W)', category: 'personal' }], savedClasses), [],
    'an explicit personal task is not a class')

  const allClasses = [...savedClasses, ...found]
  for (const task of planned) {
    assert.equal(taskCategory(task, allClasses), 'academic', `${task.title} must read as academic`)
    assert.ok(taskClass(task, allClasses), `${task.title} must resolve to a class`)
  }
  assert.equal(taskClass(planned[1], allClasses).name, 'MADR 4511W')
  assert.equal(taskClass({ ...base, title: 'Essay for MADR 3801W' }, allClasses).id, 'madr3801w', 'a code later in the title still counts')
  assert.equal(taskCategory(planned[1], savedClasses), 'other', 'without the class there is nothing to link — the old behaviour')

  // Week and month views filter through the same predicate.
  assert.equal(planned.filter(t => matchesTaskFilters(t, 'other', 'all', allClasses)).length, 0, 'no class task may stay under Other')
  assert.equal(planned.filter(t => matchesTaskFilters(t, 'academic', 'all', allClasses)).length, 3)
  for (const task of planned) {
    assert.equal(matchesTaskFilters(task, 'all', 'madr4511w', allClasses), task.id === 'p2', 'the class filter must select exactly its own tasks')
  }
  const weekDates = ['2026-10-12','2026-10-13','2026-10-14','2026-10-15','2026-10-16','2026-10-17','2026-10-18']
  const filteredWeek = calendarSegments(planned.filter(t => matchesTaskFilters(t, 'all', 'madr3801w', allClasses)), weekDates)
  assert.deepEqual(filteredWeek.map(s => s.task.id), ['p3'], 'the week grid shows only the filtered class')
  // The month view lays out one week row at a time, exactly as DurationCalendar does.
  const firstOfMonth = new Date(Date.UTC(2026, 9, 1))
  const gridStart = new Date(firstOfMonth)
  gridStart.setUTCDate(firstOfMonth.getUTCDate() - ((firstOfMonth.getUTCDay() + 6) % 7))
  const monthRows = Array.from({ length: 5 }, (_, week) => Array.from({ length: 7 }, (_, day) => {
    const date = new Date(gridStart)
    date.setUTCDate(gridStart.getUTCDate() + week * 7 + day)
    return date.toISOString().slice(0, 10)
  }))
  const monthEntries = planned.filter(t => matchesTaskFilters(t, 'academic', 'madr3801w', allClasses))
  assert.deepEqual(monthRows.flatMap(row => calendarSegments(monthEntries, row)).map(s => s.task.id), ['p3'],
    'the month grid filters the same way and shows the task once')

  // The repair list behind the Settings button.
  assert.deepEqual(unlabeledClassTasks(planned, allClasses).map(u => [u.task.id, u.item.id]),
    [['p1', 'madr3012'], ['p2', 'madr4511w'], ['p3', 'madr3801w']])
  assert.deepEqual(unlabeledClassTasks([{ ...planned[1], class_id: 'madr4511w' }], allClasses), [], 'a stored class needs no repair')

  // ── Tags and the filter dropdown must come from one list ──────────────────
  for (const task of [...planned, { ...base, category: 'personal' }, { ...base, category: undefined }]) {
    const label = taskCategory(task, allClasses)
    assert.ok(CATEGORIES.some(c => c.value === label), `the ${label} tag must be selectable in the dropdown`)
  }
  assert.ok(CATEGORIES.some(c => c.value === 'other'), 'Other is a real category, so it stays in both lists')
  const filtersSource = await readFile('src/components/tasks/TaskFilters.tsx', 'utf8')
  // The filter is two groups only: Academic (every class together) and Personal.
  assert.ok(filtersSource.includes("['academic', 'personal']"), 'the filter offers Academic and Personal')
  assert.ok(!filtersSource.includes('classes.map'), 'there is no per-class filter column')

  console.log('Planner regression checks passed: metadata compatibility, inclusive ranges, legacy plans, continuation, collision-free bars, historical colors, unique task counts, class discovery from titles, and week/month filtering.')
} finally { await rm(temp, { recursive: true, force: true }) }
