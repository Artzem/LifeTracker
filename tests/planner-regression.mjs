import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'

const temp = await mkdtemp(join(tmpdir(), 'lifetracker-tests-'))
try {
  const output = join(temp, 'planner.mjs')
  await build({ stdin: { contents: `export * from './src/utils/taskMetadata'; export * from './src/utils/monthlyPlanner'; export * from './src/utils/calendarLayout';`, resolveDir: process.cwd(), loader: 'ts' }, outfile: output, bundle: true, platform: 'node', format: 'esm', alias: { '@': resolve('src') } })
  const { encodeTask, decodeTask, planningRange, matchesPlanningPeriod, calendarSegments, taskColor, taskCategory, taskClass, matchesTaskFilters, DEFAULT_CLASSES } = await import(pathToFileURL(output))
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
  console.log('Planner regression checks passed: metadata compatibility, inclusive ranges, legacy plans, continuation, collision-free bars, historical colors, unique task counts.')
} finally { await rm(temp, { recursive: true, force: true }) }
